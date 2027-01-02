import type { EstateView } from '@shared/will';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** Everyone who's died whose things an admin has to hand out. Under runners, so a death refreshes it */
export const useWills = (enabled: boolean) => useQuery({ queryKey: ['runners', 'wills'], queryFn: () => api<EstateView[]>('/api/bank/wills'), enabled, staleTime: 0 });
