import { useQuery } from '@tanstack/react-query';
import {
  findAccountsByFundId,
  findAccountsByMemberId,
  findAccountByFundAndMember,
} from '@/services/account.service';

export const useAccounts = () => {
  const useAccountsByMember = (memberId: string) =>
    useQuery({
      queryKey: ['accounts', 'member', memberId],
      queryFn: () => findAccountsByMemberId(memberId),
      enabled: !!memberId,
    });

  const useAccountsByFund = (fundId: string) =>
    useQuery({
      queryKey: ['accounts', 'fund', fundId],
      queryFn: () => findAccountsByFundId(fundId),
      enabled: !!fundId,
    });

  const useAccountByFundAndMember = (fundId: string, memberId: string) =>
    useQuery({
      queryKey: ['accounts', 'fund', fundId, 'member', memberId],
      queryFn: () => findAccountByFundAndMember(fundId, memberId),
      enabled: !!fundId && !!memberId,
    });

  return {
    useAccountsByMember,
    useAccountsByFund,
    useAccountByFundAndMember,
  };
};
