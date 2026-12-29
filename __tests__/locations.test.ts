import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findRegionByDistrict,
  getDistrictLabel,
  getDistrictsByRegion,
  getRegionLabel,
  REGIONS,
} from '@/lib/locations';

test('locations loads regions from regions.json', () => {
  assert.ok(REGIONS.length > 0);
});

test('locations returns localized region and district labels', () => {
  const firstRegion = REGIONS[0];
  assert.equal(getRegionLabel(firstRegion.id, 'uz'), firstRegion.name.uz);
  const districts = getDistrictsByRegion(firstRegion.id);
  if (districts.length > 0) {
    assert.equal(getDistrictLabel(districts[0].id, 'uz'), districts[0].name.uz);
    assert.equal(findRegionByDistrict(districts[0].id)?.id, firstRegion.id);
  }
});

test('locations falls back to raw id when region or district is unknown', () => {
  assert.equal(getRegionLabel('unknown-region', 'uz'), 'unknown-region');
  assert.equal(getDistrictLabel('unknown-district', 'en'), 'unknown-district');
  assert.equal(findRegionByDistrict('unknown-district'), undefined);
});
