import { redirect } from 'next/navigation'

// Operations now lives under Clients.
export default function OperationsRedirect() {
  redirect('/dashboard/clients')
}
