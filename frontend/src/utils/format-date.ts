export function apiToInputDate(date: string): string { return date.split('-').reverse().join('-') }
export function inputToApiDate(date: string): string { return date.split('-').reverse().join('-') }
export function formatDate(date: string): string {
  return new Date(`${apiToInputDate(date)}T12:00:00`).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}
