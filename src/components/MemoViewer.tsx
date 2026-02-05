'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import { updateMemoSummary } from '@/app/actions/memos'
import remarkGfm from 'remark-gfm'

// ReactMarkdown을 동적으로 import (SSR 방지)
const ReactMarkdown = dynamic(() => import('react-markdown'), {
  ssr: false,
})

interface MemoViewerProps {
  memo: Memo | null
  isOpen: boolean
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void
  onSummaryUpdate?: (memo: Memo) => void
}

export default function MemoViewer({
  memo,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onSummaryUpdate,
}: MemoViewerProps) {
  const [summary, setSummary] = useState<string | null>(null)
  const [isSummarizing, setIsSummarizing] = useState(false)

  // 메모가 변경되면 DB에 저장된 요약을 로드
  useEffect(() => {
    if (memo) {
      setSummary(memo.summary)
    } else {
      setSummary(null)
    }
    setIsSummarizing(false)
  }, [memo])

  // ESC 키로 모달 닫기
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onClose])

  // 배경 클릭 시 모달 닫기
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      personal: 'bg-blue-900 text-blue-200',
      work: 'bg-green-900 text-green-200',
      study: 'bg-purple-900 text-purple-200',
      idea: 'bg-yellow-900 text-yellow-200',
      other: 'bg-slate-700 text-slate-200',
    }
    return colors[category as keyof typeof colors] || colors.other
  }

  if (!isOpen || !memo) return null

  const handleSummarize = async () => {
    try {
      setIsSummarizing(true)
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: memo.content }),
      })

      if (!response.ok) {
        throw new Error('Failed to summarize')
      }

      const data = await response.json()
      const newSummary = data.summary
      setSummary(newSummary)

      // DB에 요약 저장
      const updatedMemo = await updateMemoSummary(memo.id, newSummary)
      if (updatedMemo && onSummaryUpdate) {
        onSummaryUpdate(updatedMemo)
      }
    } catch (error) {
      console.error('Summarize error:', error)
      alert('메모 요약에 실패했습니다.')
    } finally {
      setIsSummarizing(false)
    }
  }

  const handleEdit = () => {
    onEdit(memo)
    onClose()
  }

  const handleDelete = () => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      onDelete(memo.id)
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50"
      onClick={handleBackdropClick}
      data-testid="memo-viewer-backdrop"
    >
      <div
        className="bg-slate-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-700"
        onClick={e => e.stopPropagation()}
        data-testid="memo-viewer-content"
      >
        <div className="p-6">
          {/* 헤더 */}
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <h2 className="text-2xl font-semibold text-slate-100 mb-3">
                {memo.title}
              </h2>
              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(memo.category)}`}
                >
                  {MEMO_CATEGORIES[memo.category as keyof typeof MEMO_CATEGORIES] ||
                    memo.category}
                </span>
                <span className="text-sm text-slate-400">
                  수정: {formatDate(memo.updatedAt)}
                </span>
                {memo.createdAt !== memo.updatedAt && (
                  <span className="text-sm text-slate-500">
                    생성: {formatDate(memo.createdAt)}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-700 rounded-lg transition-colors ml-4"
              data-testid="memo-viewer-close-btn"
              aria-label="닫기"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* 내용 */}
          <div className="mb-6">
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {memo.content}
              </ReactMarkdown>
            </div>
          </div>

          {/* AI 요약 결과 */}
          {summary && (
            <div className="mb-6 p-4 bg-indigo-900/30 border border-indigo-700/50 rounded-lg">
              <h3 className="text-sm font-semibold text-indigo-300 mb-2 flex items-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                AI 요약
              </h3>
              <div className="text-slate-200 text-sm whitespace-pre-wrap leading-relaxed">
                {summary}
              </div>
            </div>
          )}

          {/* 태그 */}
          {memo.tags.length > 0 && (
            <div className="mb-6">
              <div className="flex gap-2 flex-wrap">
                {memo.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-slate-700 text-slate-300 text-sm rounded-md"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 액션 버튼 */}
          <div className="flex gap-3 pt-4 border-t border-slate-700">
            <button
              onClick={handleSummarize}
              disabled={isSummarizing}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-800 disabled:text-indigo-400 rounded-lg transition-colors flex items-center justify-center gap-2"
              data-testid="memo-viewer-summarize-btn"
            >
              {isSummarizing ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              )}
              {isSummarizing ? '요약 중...' : '요약'}
            </button>
            <button
              onClick={handleEdit}
              className="flex-1 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors flex items-center justify-center gap-2"
              data-testid="memo-viewer-edit-btn"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              편집
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 px-4 py-2 border border-red-700 text-red-400 hover:bg-red-900/30 rounded-lg transition-colors flex items-center justify-center gap-2"
              data-testid="memo-viewer-delete-btn"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              삭제
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
