'use server'

import { createClient } from '@/lib/supabase/server'
import { Memo, MemoFormData } from '@/types/memo'

// Database row type (snake_case)
interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  summary: string | null
  created_at: string
  updated_at: string
}

// Convert database row to Memo interface (camelCase)
function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    summary: row.summary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getMemos(): Promise<Memo[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching memos:', error)
    return []
  }

  return (data as MemoRow[]).map(rowToMemo)
}

export async function getMemoById(id: string): Promise<Memo | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching memo:', error)
    return null
  }

  return rowToMemo(data as MemoRow)
}

export async function createMemo(formData: MemoFormData): Promise<Memo | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('memos')
    .insert({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .select()
    .single()

  if (error) {
    console.error('Error creating memo:', error)
    return null
  }

  return rowToMemo(data as MemoRow)
}

export async function updateMemo(
  id: string,
  formData: MemoFormData
): Promise<Memo | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('memos')
    .update({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Error updating memo:', error)
    return null
  }

  return rowToMemo(data as MemoRow)
}

export async function deleteMemo(id: string): Promise<boolean> {
  const supabase = await createClient()

  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) {
    console.error('Error deleting memo:', error)
    return false
  }

  return true
}

export async function clearAllMemos(): Promise<boolean> {
  const supabase = await createClient()

  const { error } = await supabase.from('memos').delete().neq('id', '')

  if (error) {
    console.error('Error clearing memos:', error)
    return false
  }

  return true
}

export async function updateMemoSummary(
  id: string,
  summary: string
): Promise<Memo | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('memos')
    .update({ summary })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Error updating memo summary:', error)
    return null
  }

  return rowToMemo(data as MemoRow)
}
