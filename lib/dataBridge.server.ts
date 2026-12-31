import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Product, Asset, ShadowSpecs, AuditResult } from "@/types";
import { isValidCategory } from "@/lib/categorizeProduct";

// --- Server-Side V1 Pipeline Functions (Zero Side Effects) ---

/**
 * Lazy-initialize Supabase client from Server Env.
 * Throws if keys are missing.
 */
/**
 * Lazy-initialize Supabase client from Server Env.
 * Throws if keys are missing.
 */
async function getSupabase(): Promise<SupabaseClient> {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url) throw new Error("Missing SUPABASE_URL in env");
    if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY in env");

    const { createClient } = await import("@supabase/supabase-js");

    return createClient(url, key, {
        auth: { persistSession: false },
    });
}

/**
 * Resolve product by slug (Server V1).
 */
export const getProductBySlug = async (slug: string): Promise<Product | null> => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

    if (error || !data) return null;
    return data as Product;
};

/**
 * Get latest audit (Server V1).
 */
export const getAudit = async (productId: string): Promise<ShadowSpecs | null> => {
    const supabase = await getSupabase();

    // Try to find a verified one first
    const { data: verified } = await supabase
        .from("shadow_specs")
        .select("*")
        .eq("product_id", productId)
        .eq("is_verified", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (verified) return verified as ShadowSpecs;

    // Fallback to latest
    const { data: latest } = await supabase
        .from("shadow_specs")
        .select("*")
        .eq("product_id", productId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    return (latest as ShadowSpecs) || null;
};

/**
 * Persist audit (Server V1).
 */
export const saveAudit = async (productId: string, payload: Partial<ShadowSpecs>): Promise<ShadowSpecs | null> => {
    const supabase = await getSupabase();

    // Map progressive audit format to database schema
    // Store new fields in actual_specs as a temporary solution until migration
    // Map progressive audit format to database schema

    // Extract Stage 4 fields (strengths, limitations, etc.)
    const stage4Fields = {
        strengths: (payload as any).strengths || [],
        limitations: (payload as any).limitations || [],
        practical_impact: (payload as any).practical_impact || [],
        good_fit: (payload as any).good_fit || [],
        consider_alternatives: (payload as any).consider_alternatives || [],
        metric_bars: (payload as any).metric_bars || [],
        score_interpretation: (payload as any).score_interpretation || '',
        data_confidence: (payload as any).data_confidence || ''
    };

    // Explicit field mapping as requested
    const truthScore =
        typeof (payload as any).truth_score === 'number' ? (payload as any).truth_score :
            typeof (payload as any).truth_index === 'number' ? (payload as any).truth_index :
                0;

    const claimed =
        (payload as any).claimed_specs ??
        (payload as any).advertised_claims ??
        (payload as any).claim_profile ??
        [];

    const redFlags =
        (payload as any).red_flags ??
        (payload as any).discrepancies ??
        [];

    const sourceUrls = (payload as any).source_urls ?? [];

    // Merge reality_ledger with Stage 4 fields into actual_specs JSONB
    const realityLedger = (payload as any).actual_specs ?? (payload as any).reality_ledger ?? [];
    const actualSpecsCombined = {
        ...stage4Fields,
        reality_ledger: realityLedger // Keep strictly as array inside if needed later
    };

    const auditData = {
        product_id: productId,
        claimed_specs: claimed,
        actual_specs: actualSpecsCombined, // Stores both Stage 4 data and reality ledger
        red_flags: redFlags,
        truth_score: truthScore,
        source_urls: sourceUrls,
        is_verified: !!payload.is_verified,
        updated_at: new Date().toISOString(),
        // Persist stages if provided in payload (redundancy for safety)
        ...((payload as any).stages ? { stages: (payload as any).stages } : {})
    };

    // UPSERT: insert or update on conflict with product_id unique constraint
    const { data, error } = await supabase
        .from("shadow_specs")
        .upsert(auditData, {
            onConflict: 'product_id',
            ignoreDuplicates: false // Always update on conflict
        })
        .select()
        .single();

    if (error) {
        console.error("Failed to save audit:", error);
        console.error("Error details:", JSON.stringify(error, null, 2));
        return null;
    }

    console.log(`[Server] Audit saved successfully for product ${productId}:`, {
        id: data.id,
        truth_score: data.truth_score,
        is_verified: data.is_verified,
        items_count: claimed.length
    });

    return data as ShadowSpecs;
};

// Helper: Convert ShadowSpecs -> App-Level AuditResult
export const mapShadowToResult = (specs: ShadowSpecs): AuditResult => {
    // Derive status from truth_score
    let status: "ready" | "provisional" | "failed" = "failed";
    if (specs.is_verified && specs.truth_score && specs.truth_score >= 80) {
        status = "ready";
    } else if (specs.truth_score && specs.truth_score >= 40) {
        status = "provisional";
    }

    // Extract Stage 4 fields from actual_specs if they exist
    const stage4Data = typeof specs.actual_specs === 'object' && specs.actual_specs !== null
        ? specs.actual_specs as any
        : {};

    // Helper to pick first non-empty array
    const pickNonEmpty = (arr: any) => (Array.isArray(arr) && arr.length > 0 ? arr : null);

    // Robust Reality Ledger Extraction
    // Priority: Stage 4 (Final) -> Stage 3 (Source) -> Stage 1 (Shim) -> Empty
    const reality_ledger =
        pickNonEmpty(stage4Data.reality_ledger) ??
        pickNonEmpty(specs.stages?.stage_3?.data?.reality_ledger) ??
        pickNonEmpty(specs.stages?.stage_1?.data?.reality_ledger) ??
        [];

    // Extract any existing stages from the DB blob, or mock "done" states if this is a verified legacy record
    const baseStages: any = specs.stages && typeof specs.stages === 'object' ? specs.stages : {};
    const mockDone = { status: "done" as const, completed_at: specs.created_at, ttl_days: 0, data: {} };

    // For V1 records from shadow_specs, if it has a truth score, it means it completed the full pipeline.
    const isActuallyComplete = specs.truth_score !== null && specs.truth_score !== undefined;

    const stages = {
        stage_1: baseStages.stage_1 || (isActuallyComplete ? mockDone : undefined),
        stage_2: baseStages.stage_2 || (isActuallyComplete ? mockDone : undefined),
        stage_3: (() => {
            const s3Base = baseStages.stage_3 || (isActuallyComplete ? { ...mockDone } : undefined);
            if (!s3Base) return undefined;
            // Inject red_flags into stage_3.data.entries if they're empty/missing
            const existingEntries = s3Base?.data?.entries || s3Base?.data?.discrepancies || [];
            const redFlags = Array.isArray(specs.red_flags) ? specs.red_flags : [];
            if (existingEntries.length === 0 && redFlags.length > 0) {
                return {
                    ...s3Base,
                    data: {
                        ...s3Base.data,
                        entries: redFlags,
                    }
                };
            }
            return s3Base;
        })(),
        stage_4: (() => {
            const s4Base = baseStages.stage_4 || (isActuallyComplete ? { ...mockDone } : undefined);
            if (!s4Base) return undefined;
            // Inject stage4Data (strengths, limitations, etc.) into stage_4.data when it's empty
            const hasVerdictData = !!(
                s4Base?.data?.strengths?.length ||
                s4Base?.data?.metric_bars?.length ||
                s4Base?.data?.truth_index != null
            );
            if (!hasVerdictData && Object.keys(stage4Data).length > 0) {
                return {
                    ...s4Base,
                    data: {
                        ...s4Base.data,
                        ...stage4Data,
                        truth_index: specs.truth_score,
                    }
                };
            }
            return s4Base;
        })(),
    };
    return {
        assetId: specs.product_id,
        analysis: {
            status,
            last_run_at: specs.created_at,
        },
        // Fall back to actual_specs ({label,value} array) when claimed_specs is empty.
        // This covers products like charge controllers that were audited without a pre-seeded claim profile.
        claim_profile: (Array.isArray(specs.claimed_specs) && specs.claimed_specs.length > 0)
            ? specs.claimed_specs
            : (Array.isArray(specs.actual_specs) ? specs.actual_specs : []),
        reality_ledger,
        discrepancies: Array.isArray(specs.red_flags) ? specs.red_flags : [],
        truth_index: specs.truth_score,
        stages: stages as any,
        // Include Stage 4 fields
        strengths: stage4Data.strengths || [],
        limitations: stage4Data.limitations || [],
        practical_impact: stage4Data.practical_impact || [],
        good_fit: stage4Data.good_fit || [],
        consider_alternatives: stage4Data.consider_alternatives || [],
        metric_bars: stage4Data.metric_bars || [],
        score_interpretation: stage4Data.score_interpretation || '',
        data_confidence: stage4Data.data_confidence || ''
    };
};

// ============ Audit Run (Async Queue) Helpers ============

import { AuditRun } from '@/types';

/**
 * Create a new audit run job
 */
export const createAuditRun = async (productId: string): Promise<AuditRun | null> => {
    const supabase = await getSupabase();

    const { data, error } = await supabase
        .from("audit_runs")
        .insert({
            product_id: productId,
            status: 'pending',
            progress: 0,
        })
        .select()
        .single();

    if (error) {
        console.error("Failed to create audit run:", error);
        return null;
    }

    return data as AuditRun;
};

/**
 * Get audit run by ID
 */
export const getAuditRun = async (runId: string): Promise<AuditRun | null> => {
    const supabase = await getSupabase();

    const { data, error } = await supabase
        .from("audit_runs")
        .select("*")
        .eq("id", runId)
        .single();

    if (error) {
        console.error("Failed to get audit run:", error);
        return null;
    }

    return data as AuditRun;
};

/**
 * Get active audit run for a product
 */
export const getActiveAuditRun = async (productId: string): Promise<AuditRun | null> => {
    const supabase = await getSupabase();

    const { data, error } = await supabase
        .from("audit_runs")
        .select("*")
        .eq("product_id", productId)
        .in("status", ["pending", "running"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error("Failed to get active audit run:", error);
        return null;
    }

    return data as AuditRun | null;
};

/**
 * Update audit run status
 */
export const updateAuditRun = async (
    runId: string,
    updates: Partial<AuditRun>
): Promise<boolean> => {
    const supabase = await getSupabase();

    const { error } = await supabase
        .from("audit_runs")
        .update(updates)
        .eq("id", runId);

    if (error) {
        console.error("Failed to update audit run:", error);
        return false;
    }

    return true;
};

/**
 * Get aggregate statistics for the ledger (Server V1).
 * Returns real-time counts for Coverage page.
 * Assumes DB unique constraint on shadow_specs(product_id).
 */
export const getLedgerStats = async () => {
    try {
        const supabase = await getSupabase();
        const now = new Date();

        // 1. Total Assets
        const { count: totalAssets, error: totalError } = await supabase
            .from("products")
            .select("*", { count: 'exact', head: true });

        // 2. Verified Assets
        // Fetch only what's needed to reduce payload size
        const { data: allSpecs, error: specsError } = await supabase
            .from("shadow_specs")
            .select("truth_score, claimed_specs, stages, created_at");

        let verifiedCount = 0;
        let maxCreatedAt: string | null = null;

        if (allSpecs) {
            for (const spec of allSpecs) {
                // Defensive checks for stages object
                const stages = spec.stages && typeof spec.stages === 'object' ? spec.stages as any : {};
                const s3 = stages.stage_3?.status === 'done';
                const s4 = stages.stage_4?.status === 'done';
                const score = (spec.truth_score ?? 0) >= 80;
                const claimsCount = Array.isArray(spec.claimed_specs) ? spec.claimed_specs.length : 0;
                const claimsGate = claimsCount >= 3;

                if (s3 && s4 && score && claimsGate) {
                    verifiedCount++;
                }

                if (spec.created_at && (!maxCreatedAt || spec.created_at > maxCreatedAt)) {
                    maxCreatedAt = spec.created_at;
                }
            }
        }

        // 3. Pending Audits (Unfiltered per prod-safe policy)
        const { count: pendingAudits, error: pendingError } = await supabase
            .from("audit_runs")
            .select("*", { count: 'exact', head: true })
            .in("status", ["pending", "running"]);

        if (totalError || specsError || pendingError) {
            console.error("Supabase error in getLedgerStats:", { totalError, specsError, pendingError });
        }

        return {
            totalAssets: totalAssets || 0,
            verifiedAssets: verifiedCount,
            provisionalAssets: Math.max(0, (totalAssets || 0) - verifiedCount),
            pendingAudits: pendingAudits || 0,
            lastChecked: now.toISOString(),
            ledgerUpdatedAt: maxCreatedAt || now.toISOString()
        };
    } catch (err) {
        console.error("Critical error in getLedgerStats:", err);
        return {
            totalAssets: 0,
            verifiedAssets: 0,
            provisionalAssets: 0,
            pendingAudits: 0,
            lastChecked: new Date().toISOString(),
            ledgerUpdatedAt: new Date().toISOString()
        };
    }
};

/**
 * Fetch verified products + summary audit data by category (For Category Hubs)
 */
export const getProductsByCategoryWithAudits = async (categorySlug: string) => {
    const supabase = await getSupabase();

    // 1) Fetch Products in category
    const { data: products, error: pErr } = await supabase
        .from("products")
        .select("*")
        .eq("category", categorySlug)
        .eq("is_hidden", false)
        .order("model_name");

    if (pErr || !products) return [];

    // 2) Fetch verified audits
    const productIds = products.map((p) => p.id);
    const { data: shadows, error: sErr } = await supabase
        .from("shadow_specs")
        .select("product_id, is_verified, truth_score, created_at, actual_specs, red_flags, claimed_specs")
        .in("product_id", productIds)
        // We only want verified ones for the Truth Index table
        .eq("is_verified", true);

    if (sErr) console.warn("[DataBridge Server] Error fetching shadows in getProductsByCategoryWithAudits", sErr);

    const shadowMap = new Map((shadows || []).map((s) => [s.product_id, s]));

    // 3) Map together
    return products.map((p) => {
        const shadow = shadowMap.get(p.id);
        const actualSpecs = typeof shadow?.actual_specs === 'object' && shadow.actual_specs !== null ? (shadow.actual_specs as any) : {};

        return {
            ...p,
            verified: !!shadow?.is_verified,
            truth_score: shadow?.truth_score || null,
            // Provide sensible defaults if missing, mimicking the Verdict Snapshot
            key_strength: actualSpecs.strengths?.[0] || 'Technical parity verified',
            key_limitation: actualSpecs.limitations?.[0] || 'Pricing or marketing may diverge',
        };
    });
};

export interface RelatedPeerProduct {
    slug: string;
    brand: string;
    model_name: string;
    truth_score: number | null;
    capacity_wh: number | null;
    continuous_w: number | null;
}

/**
 * Return the closest same-category audited peer products for internal linking & head-to-head comparisons.
 * Deterministic and symmetric-friendly so every audited product receives incoming links (no orphans).
 */
export const getRelatedPeerProducts = async (
    product: Product,
    limit: number = 4
): Promise<RelatedPeerProduct[]> => {
    try {
        const supabase = await getSupabase();
        const category = product.category || 'portable_power_station';

        const { data: candidates, error: pErr } = await supabase
            .from("products")
            .select("id, slug, brand, model_name, technical_specs")
            .eq("category", category)
            .eq("is_hidden", false)
            .not("slug", "is", null)
            .limit(400);

        if (pErr || !candidates || candidates.length <= 1) return [];

        const ids = candidates.map((c: any) => c.id);
        const { data: shadows } = await supabase
            .from("shadow_specs")
            .select("product_id, truth_score")
            .in("product_id", ids)
            .not("truth_score", "is", null);

        const scoreMap = new Map<string, number>();
        for (const s of shadows || []) {
            if (typeof s.truth_score === 'number') {
                scoreMap.set(s.product_id, s.truth_score);
            }
        }

        const extractNum = (specs: any, keys: string[]): number | null => {
            if (!specs || typeof specs !== 'object' || Array.isArray(specs)) return null;
            for (const k of keys) {
                const v = Number(specs[k]);
                if (!Number.isNaN(v) && v > 0) return v;
            }
            return null;
        };

        const targetCap = extractNum(product.technical_specs, ['storage_capacity_wh', 'capacity_wh']);
        const targetOut = extractNum(product.technical_specs, ['continuous_ac_output_w', 'ac_output_w']);

        // Build sorted audited pool (including current product for circular neighbor lookup)
        const pool = candidates
            .filter((c: any) => scoreMap.has(c.id))
            .map((c: any) => ({
                slug: String(c.slug),
                brand: String(c.brand || ''),
                model_name: String(c.model_name || c.slug),
                truth_score: scoreMap.get(c.id) ?? null,
                capacity_wh: extractNum(c.technical_specs, ['storage_capacity_wh', 'capacity_wh']),
                continuous_w: extractNum(c.technical_specs, ['continuous_ac_output_w', 'ac_output_w']),
            }))
            .sort((a, b) => {
                const capDiff = (a.capacity_wh ?? 0) - (b.capacity_wh ?? 0);
                if (capDiff !== 0) return capDiff;
                return a.slug.localeCompare(b.slug);
            });

        const others = pool.filter((c) => c.slug !== product.slug);
        if (others.length === 0) return [];

        // If numeric specs exist, rank by spec proximity (preferring competing brands slightly)
        if (targetCap || targetOut) {
            const scored = others.map((c) => {
                const capDelta = targetCap && c.capacity_wh
                    ? Math.abs(c.capacity_wh - targetCap) / Math.max(targetCap, 1)
                    : 1.5;
                const outDelta = targetOut && c.continuous_w
                    ? Math.abs(c.continuous_w - targetOut) / Math.max(targetOut, 1)
                    : 1.5;
                const sameBrandPenalty = c.brand.toLowerCase() === (product.brand || '').toLowerCase() ? 0.15 : 0;
                return { peer: c, dist: capDelta + outDelta * 0.5 + sameBrandPenalty };
            });

            scored.sort((a, b) => a.dist - b.dist || a.peer.slug.localeCompare(b.peer.slug));
            return scored.slice(0, limit).map((s) => s.peer);
        }

        // Deterministic circular-neighbor selection in slug order so every item gets equal incoming links
        const selfIdx = pool.findIndex((c) => c.slug === product.slug);
        const startIdx = selfIdx >= 0 ? selfIdx : 0;
        const picked: RelatedPeerProduct[] = [];
        const offsets = [1, -1, 2, -2, 3, -3];
        for (const off of offsets) {
            if (picked.length >= limit) break;
            const idx = (startIdx + off + pool.length) % pool.length;
            const candidate = pool[idx];
            if (candidate && candidate.slug !== product.slug && !picked.some((p) => p.slug === candidate.slug)) {
                picked.push(candidate);
            }
        }
        return picked;
    } catch (err) {
        console.warn("[DataBridge Server] getRelatedPeerProducts failed:", err);
        return [];
    }
};
