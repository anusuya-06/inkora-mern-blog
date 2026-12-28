import { describe, expect, it } from 'vitest';
import { buildPageList } from './pagination';

describe('buildPageList', () => {
  it('lists every page when there are seven or fewer', () => {
    expect(buildPageList(1, 1)).toEqual([1]);
    expect(buildPageList(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageList(7, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('shows leading pages and an ellipsis near the start', () => {
    expect(buildPageList(2, 10)).toEqual([1, 2, 3, 4, 'ellipsis-4', 10]);
  });

  it('shows neighbours and ellipses in the middle', () => {
    expect(buildPageList(5, 10)).toEqual([1, 'ellipsis-1', 4, 5, 6, 'ellipsis-6', 10]);
  });

  it('shows trailing pages and an ellipsis near the end', () => {
    expect(buildPageList(9, 10)).toEqual([1, 'ellipsis-1', 7, 8, 9, 10]);
    expect(buildPageList(10, 10)).toEqual([1, 'ellipsis-1', 7, 8, 9, 10]);
  });

  it('fills a single gap without an ellipsis', () => {
    expect(buildPageList(1, 8)).toEqual([1, 2, 3, 4, 'ellipsis-4', 8]);
  });
});
