import { getGitHubLoginUrl } from '../../../api/authApi';

export const useLogin = () => {
  const loginWithGitHub = () => {
    window.location.href = getGitHubLoginUrl();
  };

  return { loginWithGitHub };
};
