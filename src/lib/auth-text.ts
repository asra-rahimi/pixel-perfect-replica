/** Persian text for the sign-in errors people actually meet. */
export function authMessage(e: { code?: string | undefined; message: string }): string {
  switch (e.code) {
    case "invalid_credentials":
      return "ایمیل یا رمز عبور درست نیست.";
    case "email_not_confirmed":
      return "ایمیل شما هنوز تأیید نشده است. پیوند داخل ایمیل را باز کنید.";
    case "user_already_exists":
    case "email_exists":
      return "با این ایمیل حساب دارید. وارد شوید.";
    case "weak_password":
      return "این رمز ساده یا لو رفته است. رمز دیگری انتخاب کنید.";
    case "same_password":
      return "رمز تازه باید با رمز قبلی فرق کند.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "درخواست‌ها زیاد شد. چند دقیقه بعد دوباره تلاش کنید.";
    default:
      return "انجام نشد. اتصال را بررسی و دوباره تلاش کنید.";
  }
}
