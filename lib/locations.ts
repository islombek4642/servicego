import regionsData from '@/data/regions.json';
import type { LanguageCode } from '@/lib/types';

export interface DistrictItem {
  id: string;
  name: Record<LanguageCode, string>;
}

export interface RegionItem {
  id: string;
  name: Record<LanguageCode, string>;
  districts: DistrictItem[];
}

export const REGIONS = regionsData as RegionItem[];

export function getRegionById(regionId: string): RegionItem | undefined {
  return REGIONS.find((r) => r.id === regionId);
}

export function getDistrictsByRegion(regionId: string): DistrictItem[] {
  return getRegionById(regionId)?.districts ?? [];
}

export function getRegionLabel(regionId: string, lang: LanguageCode): string {
  const region = getRegionById(regionId);
  return region ? region.name[lang] ?? region.name.uz : regionId;
}

export function findRegionByDistrict(districtId: string): RegionItem | undefined {
  return REGIONS.find((r) => r.districts.some((d) => d.id === districtId));
}

export function getDistrictLabel(districtId: string, lang: LanguageCode): string {
  for (const region of REGIONS) {
    const found = region.districts.find((d) => d.id === districtId);
    if (found) return found.name[lang] ?? found.name.uz;
  }
  return districtId;
}

