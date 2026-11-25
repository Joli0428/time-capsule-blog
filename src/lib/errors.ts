// Turn Supabase / database error messages into the wording used in the Figma screens.
const MESSAGES: [RegExp, string][] = [
  [/Invalid login credentials/i, '電子郵件或密碼錯誤'],
  [/Email not confirmed/i, '請先到信箱點擊確認連結，再登入'],
  [/User already registered/i, '此電子郵件已被使用'],
  [/Password should be at least/i, '密碼至少需要 6 個字元'],
  [/rate limit/i, '操作太頻繁，請稍後再試'],
  [/Invalid invite code/i, '邀請碼無效，請再確認一次'],
  [/already joined this group/i, '你已經在這個群組裡了'],
  [/Group name cannot be blank/i, '群組名稱不能空白'],
  [/group creator cannot leave/i, '建立者不能退出群組'],
  [/already unlocked and can no longer be edited/i, '星球已解鎖，不能再修改名稱或時間'],
  [/can only stay the same or move later/i, '時間只能維持原本或延後，不能提前'],
  [/capsule_check/i, '投稿截止時間須早於解鎖時間'],
  [/submission_pkey/i, '你已經投過稿了，請改用「修改我的投稿」'],
  [/row-level security/i, '你沒有權限做這個操作，或投稿已截止'],
  [/Capsule not found/i, '找不到這顆星球'],
  [/Failed to fetch/i, '連線失敗，請檢查網路後再試一次'],
]

export function toMessage(error: { message: string } | null | undefined): string {
  if (!error) return ''
  const hit = MESSAGES.find(([re]) => re.test(error.message))
  return hit ? hit[1] : error.message
}
