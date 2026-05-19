export type StackColor = { fg: string; border: string }
export type StackCategory = 'language' | 'framework' | 'tool' | 'database'
export type Stack = {
  id: string
  name: string
  category: StackCategory
  color: StackColor
}
export type CategoryFilter = 'all' | StackCategory
