'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Memo, MemoFormData } from '@/types/memo'
import {
  getMemos as fetchMemos,
  createMemo as createMemoAction,
  updateMemo as updateMemoAction,
  deleteMemo as deleteMemoAction,
  getMemoById as fetchMemoById,
  clearAllMemos as clearAllMemosAction,
} from '@/app/actions/memos'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  // 메모 로드 (Supabase에서)
  useEffect(() => {
    let isMounted = true

    const loadMemos = async () => {
      try {
        setLoading(true)
        const loadedMemos = await fetchMemos()

        if (isMounted) {
          setMemos(loadedMemos)
          setLoading(false)
        }
      } catch (error) {
        console.error('Failed to load memos:', error)
        if (isMounted) {
          setMemos([])
          setLoading(false)
        }
      }
    }

    loadMemos()

    return () => {
      isMounted = false
    }
  }, [])

  // 메모 생성
  const createMemo = useCallback(async (formData: MemoFormData): Promise<Memo | null> => {
    const newMemo = await createMemoAction(formData)

    if (newMemo) {
      // 새 메모를 맨 앞에 추가
      setMemos(prev => [newMemo, ...prev])
    }

    return newMemo
  }, [])

  // 메모 업데이트
  const updateMemo = useCallback(
    async (id: string, formData: MemoFormData): Promise<void> => {
      const updatedMemo = await updateMemoAction(id, formData)

      if (updatedMemo) {
        setMemos(prev =>
          prev.map(memo => (memo.id === id ? updatedMemo : memo))
        )
      }
    },
    []
  )

  // 메모 삭제
  const deleteMemo = useCallback(async (id: string): Promise<void> => {
    const success = await deleteMemoAction(id)

    if (success) {
      setMemos(prev => prev.filter(memo => memo.id !== id))
    }
  }, [])

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    async (id: string): Promise<Memo | undefined> => {
      // 먼저 로컬 상태에서 찾기
      const localMemo = memos.find(memo => memo.id === id)
      if (localMemo) return localMemo

      // 없으면 서버에서 가져오기
      const memo = await fetchMemoById(id)
      return memo || undefined
    },
    [memos]
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    // 카테고리 필터링
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(memo => memo.category === selectedCategory)
    }

    // 검색 필터링
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        memo =>
          memo.title.toLowerCase().includes(query) ||
          memo.content.toLowerCase().includes(query) ||
          memo.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 모든 메모 삭제
  const clearAllMemos = useCallback(async (): Promise<void> => {
    const success = await clearAllMemosAction()

    if (success) {
      setMemos([])
      setSearchQuery('')
      setSelectedCategory('all')
    }
  }, [])

  // 메모 새로고침 (서버에서 다시 로드)
  const refreshMemos = useCallback(async (): Promise<void> => {
    setLoading(true)
    const loadedMemos = await fetchMemos()
    setMemos(loadedMemos)
    setLoading(false)
  }, [])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    // 상태
    memos: filteredMemos,
    allMemos: memos,
    loading,
    searchQuery,
    selectedCategory,
    stats,

    // 메모 CRUD
    createMemo,
    updateMemo,
    deleteMemo,
    getMemoById,

    // 필터링 & 검색
    searchMemos,
    filterByCategory,

    // 유틸리티
    clearAllMemos,
    refreshMemos,
  }
}
