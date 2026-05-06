import type { GithubRepoParseRequest, GithubRepoParseData, ApiResponse } from '../types/github';
import { MOCK_API_RESPONSE } from './mocks';

export const parseGithubRepo = async (request: GithubRepoParseRequest): Promise<ApiResponse<GithubRepoParseData>> => {
  // For now, return mock data as requested
  console.log('Fetching repo data for:', request.owner, request.repo);
  
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  return MOCK_API_RESPONSE;

  /* 
  // Real API implementation
  const response = await fetch('/api/v1/github/repositories/parse', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to parse repository');
  }

  return response.json();
  */
};
