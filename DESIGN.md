# Thiết kế VNUDocs

Đọc file này trước khi làm giao diện. Giá trị thật nằm trong `src/themes/vnudocs/vnudocsTheme.ts`; nếu hai bên lệch nhau thì theo file theme rồi sửa lại đây. Xem mẫu tại `/dev/style-guide` khi chạy `npm run dev`.

## Tinh thần

Tối giản, thoáng, dễ đọc. Nền xám, thẻ trắng, chữ và nút đen. Màu pastel chỉ là điểm nhấn. Nội dung là tài liệu và người đóng góp, giao diện đứng phía sau. Chỉ có giao diện sáng.

## Màu và vai trò

| Token | Giá trị | Dùng cho |
| --- | --- | --- |
| `--color-background-body` | #e0e0e0 | Nền trang |
| `--color-background-card`, `--color-background-surface` | #ffffff | Thẻ, bảng, ô nhập |
| `--color-text-primary`, `--color-accent` | #0b0b0b | Chữ chính, nút chính, vòng focus |
| `--color-text-secondary` | #5a5a61 | Chú thích, thông tin phụ |
| `--color-border-control` | #6f6f77 | Viền ô nhập |
| `--color-background-blue` | #c3d3fb | Nhãn Slide, avatar |
| `--color-background-pink` | #fbc9c0 | Nhãn Đề thi, avatar, nút xóa |
| `--color-background-purple` | #dcdef8 | Nhãn Lab/Code, avatar |
| `--color-background-gray` | #ececee | Nhãn Ghi chú |

- Chữ trên nền pastel luôn là đen.
- Chữ đạt ít nhất 4.5:1; viền ô nhập và vòng focus ít nhất 3:1.
- Không dùng màu làm dấu hiệu duy nhất: nhãn, lỗi và trạng thái luôn có chữ.
- Trang và component chỉ dùng token, không viết mã màu.

## Chữ

Be Vietnam Pro cho mọi chữ.

| Loại | Độ đậm | Ghi chú |
| --- | --- | --- |
| Tiêu đề hiển thị (`display-1` đến `display-3`) | 400 | Khoảng cách chữ -0.02em, tự nhỏ lại trên điện thoại |
| Tiêu đề thường | 500 | Mỗi trang một `h1`, không nhảy cấp |
| Nội dung | 400 | 16px |
| Chú thích | 400 | 14px, chỉ cho thông tin phụ |

Tiêu đề lớn có chiều cao dòng 1.4 để dấu chồng (Ệ, Ẵ, Ỗ) không chạm dòng trên. Không giảm con số này.

## Khoảng cách và bo góc

- Dùng thang khoảng cách của Astryx qua `gap` và `padding`. Khoảng cách giữa các phần lớn hơn rõ rệt khoảng cách trong một phần.
- Nội dung nằm trong khung giữa trang, có chiều rộng tối đa.
- Nút và ô nhập bo 8px, thẻ bo 12px, nhãn bo 4px.
- Thẻ tách khỏi nền bằng màu. Bóng chỉ dùng cho lớp nổi như menu và cửa sổ nổi, và phải nhẹ.
- Màn hình 390px không được cuộn ngang.

## Gradient

`SoftGradient` chỉ dùng ở ba nơi: trang chủ (`horizon`, phụ là `drift`), đăng nhập (`corner`), bảng xếp hạng (`crest`). Mỗi trang tối đa một mảng. Gradient đứng yên và chỉ để trang trí. Chữ đặt trên gradient là đen và không nằm trên vùng mận ở mép.

## Trạng thái component

- Nút: thường, rê chuột, nhấn, focus, bị tắt, đang xử lý. Mỗi khu vực chỉ có một nút đen.
- Vòng focus đen 2px, hiện ngay, không bao giờ bị ẩn.
- Mỗi vùng dữ liệu có đủ bốn trạng thái: đang tải, trống, lỗi, có dữ liệu. Trạng thái trống nói rõ bước tiếp theo.
- Bộ lọc ở trang thật được lưu trên URL.
- Chuyển động chỉ để báo thay đổi trạng thái, và tôn trọng `prefers-reduced-motion`.
- `UserAvatar` có ba cỡ 32, 48, 96. Không có ảnh hoặc ảnh lỗi thì hiện ký tự trên nền pastel cố định theo id.
- `DocumentTypeTag` luôn có chữ, lấy từ `src/lib/labels.ts`.

## Logo trường

- Luôn dùng `SchoolBadge`, file gốc nằm trong `public/schools/`.
- Không vẽ lại, đổi màu, bóp méo hay cắt logo. Logo nằm trọn trong vòng tròn trắng viền mảnh.
- Trường khác thuộc VNU hiện chữ "VNU", không dùng logo.
- Logo chỉ cho biết người dùng thuộc trường nào. Không đặt logo ở chỗ khiến người xem hiểu là trường bảo trợ trang.

## Câu chữ

- Tiếng Việt, ngắn, nói thẳng. Viết hoa chữ đầu câu.
- Nút bắt đầu bằng động từ: "Tải tài liệu lên", "Xóa bộ lọc".
- Lỗi nói chuyện gì xảy ra và cách sửa, không đổ lỗi cho người dùng.
- Dữ liệu mẫu phải ghi rõ là mẫu.

## Không làm

- Chữ in hoa giãn cách.
- Dòng chữ nhỏ trang trí phía trên tiêu đề.
- Chuỗi thông tin nối bằng dấu chấm giữa.
- Thẻ lồng thẻ.
- Gradient tím-xanh gắt.
- Số liệu, lời khen hay logo đối tác bịa.
- Emoji.
