import type { SnsSuggestItem, SnsSuggestApiResponse, ApiSnsSuggestItem } from './types'
import { apiClient } from '@/lib/api'

// Use absolute URL in production, relative in development
const API_BASE_URL = import.meta.env.MODE === 'production' 
  ? `${import.meta.env.VITE_API_TARGET}/api`
  : '/api'

function transformApiItemToSnsSuggestItem(apiItem: ApiSnsSuggestItem): SnsSuggestItem {
  const targetMap: Record<string, string> = {
    'Executive': '経営者・役員',
    'マーケティング担当者、営業部門の関係者': 'マーケティング'
  }

  return {
    id: apiItem.id,
    platform: apiItem.platform,
    keywords: apiItem.keyword,
    content: apiItem.content,
    target: targetMap[apiItem.target] || apiItem.target,
    engagement: {
      rate: `${((apiItem.engagement.engagement_rate ?? 0) * 100).toFixed(1)}%`,
      impressions: apiItem.engagement.impression_cnt || 0,
      distribution_count: apiItem.engagement.reach_cnt || apiItem.engagement.impression_cnt || 0
    },
    expandedContent: {
      fullText: apiItem.content,
      reasoning: apiItem.intent,
      metrics: {
        participants: Math.floor((apiItem.engagement.impression_cnt || 0) * 0.01),
        comments: Math.floor((apiItem.engagement.impression_cnt || 0) * 0.005),
        shares: apiItem.engagement.repost_cnt || Math.floor((apiItem.engagement.impression_cnt || 0) * 0.002),
        saves: Math.floor((apiItem.engagement.impression_cnt || 0) * (apiItem.engagement.save_rate || 0.001)),
        clicks: Math.floor((apiItem.engagement.impression_cnt || 0) * (apiItem.engagement.click_rate || 0.01)),
        follows: apiItem.engagement.follower_growth_cnt || 0
      }
    }
  }
}

export async function fetchPosts(): Promise<SnsSuggestItem[]> {
  try {
    console.log('🔍 SNS Suggest - Fetching posts with CSRF authentication')
    console.log('🔍 SNS Suggest - Environment check:', {
      VITE_API_TARGET: import.meta.env.VITE_API_TARGET,
      NODE_ENV: import.meta.env.NODE_ENV,
      MODE: import.meta.env.MODE
    })
    
    // apiClientを使用してCSRF認証付きでリクエスト
    const data: SnsSuggestApiResponse = await apiClient.get('/posts/')
    console.log('✅ SNS Suggest - Successfully fetched data with CSRF:', data)
    return data.items.map(transformApiItemToSnsSuggestItem)
  } catch (error) {
    console.error('🚨 SNS Suggest - API fetch failed, using mock data:', error)
    // Import mock data dynamically to avoid circular dependencies
    const { mockSnsSuggestData } = await import('./mock-data')
    return mockSnsSuggestData.items
  }
}

export async function sendLineBroadcast(id: number): Promise<void> {
  try {
    console.log('🔍 SNS Suggest - Sending LINE broadcast with CSRF authentication for ID:', id)
    // apiClientを使用してCSRF認証付きでリクエスト
    await apiClient.post(`/line/broadcast/${id}`)
    console.log('✅ SNS Suggest - Successfully sent LINE broadcast with CSRF')
  } catch (error) {
    console.error('🚨 SNS Suggest - LINE broadcast failed:', error)
    throw new Error(`Failed to send broadcast: ${error}`)
  }
}

export async function updatePost(id: number, data: { content: string; platform: string }): Promise<void> {
  try {
    console.log('🔍 SNS Suggest - Updating post with CSRF authentication for ID:', id)
    // apiClientを使用してCSRF認証付きでリクエスト
    await apiClient.put(`/posts/${id}`, data)
    console.log('✅ SNS Suggest - Successfully updated post with CSRF')
  } catch (error) {
    console.error('🚨 SNS Suggest - Post update failed:', error)
    throw new Error(`Failed to update post: ${error}`)
  }
}
