// Type-level tests for the data shapes (design section 5). expectTypeOf is checked by
// `npm run typecheck`; at run time these tests only confirm the file loads.
import { describe, expectTypeOf, it } from 'vitest';
import type {
  Checked,
  ClaimsFacts,
  Finding,
  HttpsUrl,
  LetterFact,
  PerSource,
  QuietRoom,
  RecordBundle,
  RecordSourceId,
  ScopeWord,
  SourceResult,
} from '../src/types.ts';

describe('data shapes', () => {
  it('01:11.9 a SourceResult has exactly four states', () => {
    expectTypeOf<SourceResult<number>['state']>().toEqualTypeOf<'answered' | 'failed' | 'skipped' | 'pending'>();
  });

  it('01:11.9 the record sources are exactly sources 2 to 8, and PerSource holds one value for each', () => {
    expectTypeOf<RecordSourceId>().toEqualTypeOf<'flood' | 'nri' | 'disasters' | 'nylsl' | 'water' | 'radon' | 'claims'>();
    expectTypeOf<keyof PerSource<number>>().toEqualTypeOf<RecordSourceId>();
  });

  it('01:10.9 only source 8 may be pending in the checked list and the bundle', () => {
    expectTypeOf<{ source: 'claims'; label: string; result: 'pending'; line: string }>().toExtend<Checked>();
    expectTypeOf<{ source: 'flood'; label: string; result: 'pending'; line: string }>().not.toExtend<Checked>();
    expectTypeOf<{ state: 'pending' }>().toExtend<ClaimsFacts>();
    expectTypeOf<RecordBundle['letterFacts'][number]['kind']>().toEqualTypeOf<
      'disaster-history' | 'water-system' | 'water-system-unknown'
    >();
  });

  it('01:14.1 a source link must start with https://', () => {
    expectTypeOf<'https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries'>().toExtend<HttpsUrl>();
    expectTypeOf<'http://www.fema.gov/'>().not.toExtend<HttpsUrl>();
    expectTypeOf<string>().not.toExtend<HttpsUrl>();
    expectTypeOf<Finding['link']>().toEqualTypeOf<HttpsUrl>();
    expectTypeOf<QuietRoom['link']>().toEqualTypeOf<HttpsUrl>();
    expectTypeOf<LetterFact['link']>().toEqualTypeOf<HttpsUrl>();
  });

  it('01:2.8 a scope word is one of five', () => {
    expectTypeOf<ScopeWord>().toEqualTypeOf<'this county' | 'this parish' | 'this borough' | 'this city' | 'this area'>();
  });

  it('01:15.5 the quiet house line is the exact text or null', () => {
    expectTypeOf<RecordBundle['quietHouseLine']>().toEqualTypeOf<'No high ratings on these records.' | null>();
  });

  it('01:15.7 the bundle holds the flood insurance flag', () => {
    expectTypeOf<RecordBundle['floodInsuranceStatement']>().toEqualTypeOf<boolean>();
  });

  it('a finding is never made from disasters, the water system or claims', () => {
    expectTypeOf<Finding['kind']>().toEqualTypeOf<'service-line' | 'hazard' | 'flood-zone' | 'radon'>();
  });
});
