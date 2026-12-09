export type Category = 'Seminer' | 'Atölye' | 'Söyleşi' | 'Yarışma'
export const categories: Category[] = ['Seminer', 'Atölye', 'Söyleşi', 'Yarışma']

export interface CampusEvent {
  _id: string
  owner?: string
  title: string
  category: Category
  capacity: number
  date: string
  time: string
  location: string
  description: string
  image?: string
}
export type EventFormData = Omit<CampusEvent, '_id' | 'owner' | 'capacity' | 'category'> & {
  capacity: string
  category: Category | ''
}
export type EventFormErrors = Partial<Record<keyof EventFormData, string>>
