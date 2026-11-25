// Row shapes returned by our Supabase queries (column names exactly as in the schema).

export type Role = 'creator' | 'member'

export type Group = { group_id: number; group_name: string; invite_code: string }

/** group_member joined with app_group (nested select). */
export type MyGroup = { role: Role; app_group: Group }

/** group_member joined with app_user, for the member list. */
export type Member = { user_id: string; role: Role; app_user: { username: string } | null }

export type Capsule = {
  capsule_id: number
  group_id: number | null // null = personal capsule
  user_id: string // creator
  title: string
  deadline_at: string
  unlock_at: string
}

/** capsule joined with its creator (and group name) */
export type CapsuleWithMeta = Capsule & {
  app_user: { username: string } | null
  app_group: { group_name: string } | null
}

export type Contributor = { user_id: string; username: string }

export type Submission = {
  capsule_id: number
  user_id: string
  content: string
  updated_at: string
  app_user?: { username: string } | null
}
