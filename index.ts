export type Role = "client" | "admin";
export interface Service { slug: string; name: string; summary: string; description: string; icon: string; starting_price: number; features: string[] }
export interface PortfolioProject { slug: string; title: string; category: string; summary: string; description: string; tech: string[]; year: number | null; live_url?: string | null; github_url?: string | null }
export interface Milestone { id: string; title: string; status: "pending" | "in_progress" | "done"; due_date: string | null; amount?: number | null }
export interface ProjectUpdate { id: string; body: string; created_at: string }
export interface ProjectFile { id: string; file_name: string; url?: string }
export interface Project {
  id: string; reference: string; title: string; description: string | null; status: string; progress: number; deadline: string | null; client_id: string;
  project_milestones: Milestone[]; project_updates: ProjectUpdate[]; project_files: ProjectFile[];
}
export interface LineItem { description: string; qty: number; unit_price: number }
export interface Doc { id: string; reference?: string; number?: string; status: string; subtotal: number; tax: number; total: number; items: LineItem[]; due_date?: string | null; valid_until?: string | null; created_at: string; client_id: string }
export interface Payment { id: string; amount: number; status: string; provider: string; created_at: string; invoices?: { number: string } }
export interface ClientRow { id: string; full_name: string; email: string; phone: string | null; country: string | null; company: string | null; created_at: string }
export interface Inquiry {
  id: string; reference: string; full_name: string; email: string; phone: string; country: string; company: string | null; category: string; title: string; description: string;
  features: string | null; technologies: string | null; reference_url: string | null; budget: string; deadline: string | null; priority: string; status: string; internal_notes: string | null; created_at: string;
  inquiry_attachments?: { id: string; file_name: string; url?: string }[];
}
export interface Message { id: string; sender_id: string | null; body: string; created_at: string }
export interface Stats {
  clients: number; inquiries: number; newRequests: number; active: number; completed: number; pendingPayments: number; revenueTotal: number;
  revenueByMonth: { month: string; amount: number }[]; integrations: { email: boolean; payments: boolean };
}
