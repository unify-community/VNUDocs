/** Tên miền email được đăng nhập, so khớp trọn vẹn. */
export function getDomains() {
  return (
    process.env.ALLOWED_EMAIL_DOMAINS ??
    "vnu.edu.vn,hus.edu.vn,sv.ussh.edu.vn,st.vju.ac.vn,gdscptit.dev,hsb.edu.vn,uet.edu.vn,ueb.edu.vn,ulis.vnu.edu.vn,vnuis.edu.vn"
  )
    .toLowerCase()
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
