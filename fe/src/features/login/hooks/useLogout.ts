import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom'; // 라우터 라이브러리에 맞춰 조정
import { logout } from '../../../api/authApi';

export const useLogout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear(); // 캐시된 사용자 데이터 비움
      navigate('/');
    },
  });
};
