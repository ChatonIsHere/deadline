import type { CouponView, GrantView } from '@shared/rewards';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** Every article's coupons, with who claimed them. Admins only. */
export interface ArticleCoupons {
    article: { id: string; ref: string; headline: string; published: boolean };
    coupons: CouponView[];
}

/** The latest grants. Admins only. */
export const useGrants = (enabled: boolean) => useQuery({ queryKey: ['rewards', 'grants'], queryFn: () => api<GrantView[]>('/api/rewards/grants'), enabled });

export const useAllCoupons = (enabled: boolean) => useQuery({ queryKey: ['rewards', 'coupons'], queryFn: () => api<ArticleCoupons[]>('/api/rewards/coupons'), enabled });
