import { DATA_QUALITY_LADDER, normalizeDataQualityTier } from '@/lib/design-system/dataQualityLadder';
import type { EvDoc } from '@/components/evidence/evidenceTypes';

export function formatReviewFieldValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          const label = rec.facility_name || rec.description || rec.name || rec.item_type;
          const parts: string[] = [];
          if (label) parts.push(String(label));
          if (rec.item_type && label !== rec.item_type) parts.push(`(${String(rec.item_type)})`);
          if (rec.quantity !== null && rec.quantity !== undefined) {
            const qty = Number(rec.quantity);
            const qtyText = Number.isFinite(qty) ? qty.toLocaleString('en-US') : String(rec.quantity);
            parts.push(`${qtyText}${rec.unit ? ` ${String(rec.unit)}` : ''}`);
          }
          if (parts.length > 0) return parts.join(' ');
          return Object.entries(rec)
            .filter(([, v]) => v !== null && v !== undefined && v !== '')
            .map(([k, v]) => `${k}: ${formatReviewFieldValue(v)}`)
            .join(', ');
        }
        return formatReviewFieldValue(item);
      })
      .filter(Boolean)
      .join('; ');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, v]) => v !== null && v !== undefined && v !== ''
    );
    return entries.map(([k, v]) => `${k}: ${formatReviewFieldValue(v)}`).join(', ');
  }
  return String(value);
}

export function resolveEvidenceTrustScore(
  doc: Pick<EvDoc, 'trustScore' | 'verificationLevel' | 'status'>
): number | null {
  if (typeof doc.trustScore === 'number' && Number.isFinite(doc.trustScore)) {
    return doc.trustScore;
  }
  if (doc.verificationLevel != null || doc.status === 'locked' || doc.status === 'third_party_verified') {
    const rawLevel = typeof doc.verificationLevel === 'number'
      ? `L${doc.verificationLevel}`
      : (doc.verificationLevel || 'L2');
    const tier = normalizeDataQualityTier(rawLevel);
    return DATA_QUALITY_LADDER[tier].trustScore;
  }
  return null;
}
