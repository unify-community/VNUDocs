# Tài liệu mẫu: ghi chú bằng Markdown

> Tài liệu mẫu do nhóm VNUDocs tự viết để thử trình xem. Nội dung không lấy từ giáo trình hay bài giảng nào.

Tệp này có đủ các phần hay gặp trong một bản ghi chú: tiêu đề, danh sách, bảng, khối code và liên kết. Mở tệp gốc bằng phần mềm soạn thảo sẽ thấy cách viết từng phần.

## Danh sách việc

- [x] Đọc lại ghi chú trên lớp
- [x] Gạch dưới ý chưa rõ
- [ ] Viết lại phần khó bằng lời của mình
- [ ] Nhờ bạn cùng lớp đọc thử

Danh sách có thứ tự cũng dùng được:

1. Mở bài bằng câu hỏi cần trả lời.
2. Ghi lại từng bước, mỗi bước một dòng.
3. Kết bằng một ví dụ nhỏ.

## Bảng

Bảng rộng hơn màn hình thì cuộn ngang trong khung của nó.

| Phần | Cách viết | Khi nào dùng | Ghi chú |
| --- | --- | --- | --- |
| Tiêu đề | Dấu thăng ở đầu dòng | Mở một phần mới | Không nhảy cấp tiêu đề |
| Danh sách | Dấu gạch ở đầu dòng | Các ý ngang hàng | Mỗi ý một dòng |
| Khối code | Ba dấu huyền ngược | Lệnh hoặc đoạn chương trình | Ghi thêm tên ngôn ngữ |

## Khối code

```python
def dem_tu(cau: str) -> dict[str, int]:
    """Đếm số lần mỗi từ xuất hiện trong một câu, không phân biệt chữ hoa và chữ thường."""
    ket_qua: dict[str, int] = {}
    for tu in cau.lower().split():
        ket_qua[tu] = ket_qua.get(tu, 0) + 1
    return ket_qua
```

Trong câu văn thì dùng `code ngắn` như thế này.

## Chữ và liên kết

Chữ có thể **đậm**, *nghiêng* hoặc ~~gạch ngang~~. Thử dấu tiếng Việt: ề, ầ, ồ, ỳ, ẵ, ỗ, ử, ợ, đường, nghiêng, quyển.

Liên kết ra trang khác luôn mở ở tab mới, ví dụ [trang hướng dẫn CommonMark](https://commonmark.org/help/).

---

Hết tài liệu mẫu.
