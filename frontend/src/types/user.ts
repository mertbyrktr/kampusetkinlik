export interface User {
  _id: string
  name: string
  email: string
}
export interface Credentials { email: string; password: string }
export interface Registration extends Credentials { name: string }
export interface Session { token: string; user: User }
