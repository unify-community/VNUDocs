# Thiết kế VNUDocs

Đọc file này trước khi làm giao diện. Giá trị thật nằm trong `src/themes/vnudocs/vnudocsTheme.ts`; nếu hai bên lệch nhau thì theo file theme rồi sửa lại đây. Xem mẫu tại `/dev/style-guide` khi chạy `npm run dev`.

## Tinh thần

Vui, sáng, dễ đọc. Mực tím than cho chữ và nút, tím cho điểm nhấn, màu pastel cho hình minh họa. Trang chủ, danh sách môn học, trang môn học, trang tìm kiếm và bảng xếp hạng theo bản vẽ đã duyệt `home.html`, `courses.html`, `course.html`, `search.html`, `leaderboard.html` trong `docs/design/`; các trang tài khoản và tủ tài liệu theo `upload.html`, `library.html`, `settings.html`, `dialogs.html`; tài liệu mới theo `new-documents.html`, hình trang trí theo `decoration.html`; trang pháp lý, gỡ bỏ, tranh chấp và quản trị theo `legal.html`, `takedown.html`, `dispute.html`, `admin-*.html`. Khi file này lệch với bản vẽ thì theo bản vẽ, trừ các chỗ đã đổi sau khi duyệt: không có giảng viên, cỡ chữ và hình nhỏ hơn, bảng xếp hạng gộp bục với danh sách, footer là thẻ sáng bo lớn, nền gradient chung cho cả trang, thẻ trắng bo lớn thay cho giấy dán và dây phơi. Chỉ có giao diện sáng.

Cả trang nằm trên một nền lụa màu nhạt chảy chậm, nội dung là thẻ trắng hơi trong, bo lớn, bóng mềm. Trang chủ được dùng hình nghiêng và hình minh họa. Trang đọc tài liệu, upload, cài đặt và pháp lý không nghiêng, không hình trang trí; trang tổng quan quản trị có dải chào, hình nhỏ ở thẻ số liệu và biểu đồ; ở trang đọc tài liệu nền gradient lùi lại và đứng yên.

## Màu và vai trò

| Token | Giá trị | Dùng cho |
| --- | --- | --- |
| `--color-text-primary`, `--color-accent` | #1c1628 | Chữ chính, nút chính, vòng focus |
| `--vnudocs-violet` | #5549c4 | Nút tìm kiếm, điểm nhấn |
| `--color-background-body` | #f5f4fb | Nền trang |
| `--color-background-card`, `--color-background-surface` | #ffffff | Thẻ, bảng, ô nhập |
| `--color-text-secondary` | #5a5468 | Chú thích, thông tin phụ |
| `--color-border-control` | #777089 | Viền ô nhập |
| `--color-background-blue` | #d3e0fc | Avatar, nền nhạt |
| `--color-background-pink` | #fbd0c7 | Avatar, nút xóa |
| `--color-background-purple` | #cfd0f7 | Avatar, nền nhạt |
| `--color-background-gray` | #e0def2 | Rãnh của cụm nút chọn |

Các màu còn lại có tên `--vnudocs-*` trong file theme. Chúng dành cho hình minh họa, gáy sách, bục và nền gradient, không dùng cho chữ. Nhóm `--vnudocs-aurora-*` là quầng của nền chung: chữ phụ đặt trên từng màu phải đạt 4.5:1.

- Chữ trên nền pastel là mực. Chữ trắng chỉ đặt trên `plum`, `plum-light`, `mulberry`, `violet` và nền mực.
- Vùng nền tối đặt lớp `on-dark` để chữ, liên kết và vòng focus đổi sang trắng. Thẻ sáng nằm trong đó đặt lớp `on-light`.
- Chữ đạt ít nhất 4.5:1; viền ô nhập và vòng focus ít nhất 3:1.
- Chữ trắng nằm trên hiệu ứng sáng (tia sáng sau bục hạng nhất) phải có một lớp bóng tím mờ phía sau. Chữ phụ nằm thẳng trên gradient, không có thẻ, thì pha đậm hơn `--color-text-secondary` như trang cài đặt.
- Không dùng màu làm dấu hiệu duy nhất: nhãn, lỗi và trạng thái luôn có chữ.
- Trang và component chỉ dùng token, không viết mã màu. SVG cũng vậy: `fill="var(--vnudocs-sky)"`.

## Chữ

Lexend cho tiêu đề, Be Vietnam Pro cho nội dung. Giao diện nhẹ và thoáng: phân cấp bằng cỡ chữ và khoảng trống trước, độ đậm sau. Không dùng độ đậm 700 trở lên.

| Loại | Font | Độ đậm | Cỡ và chiều cao dòng |
| --- | --- | --- | --- |
| `display-1` | Lexend | 600 | 32 đến 60px, 1.18 |
| `display-2` | Lexend | 500 | 28 đến 42px, 1.2 |
| `display-3` | Lexend | 500 | 22 đến 28px, 1.25 |
| Tiêu đề thường | Lexend | 500, số hạng và điểm 600 | Theo thang Astryx, 1.3 |
| Nội dung | Be Vietnam Pro | 400 | 16px, đoạn dẫn 18px |
| Nhãn, tên mục | Be Vietnam Pro | 500 | Theo chỗ dùng |
| Chú thích | Be Vietnam Pro | 400 | 14px, trên điện thoại 15px, chỉ cho thông tin phụ |

- Lexend tải bằng `next/font/google` trong `src/app/fonts.ts`, có subset `vietnamese`. Font này rộng hơn font thường, nên tên dài phải thử ở 320px. Ảnh chia sẻ liên kết chỉ dùng Be Vietnam Pro.
- Mỗi trang một `h1`, không nhảy cấp. Khoảng cách chữ của tiêu đề hiển thị là -0.015em.
- Chiều cao dòng ở trên theo bản vẽ và là mức thấp nhất, không giảm thêm. Ở `display-1`, chữ hoa có dấu chồng (Ỗ, Ẵ) gần chạm chân chữ dòng trên, nên tránh đặt chúng ở dòng thứ hai. Đổi font hay chiều cao dòng thì xem lại chuỗi thử dấu trong `/dev/style-guide`.

- Không để một chữ lẻ rớt xuống dòng cuối: `site.css` đặt `text-wrap: pretty` cho cả trang, còn chữ canh giữa (nút, tiêu đề trang chủ) thì `balance`. Chữ canh trái không dùng `balance`: dòng bị ngắt sớm và để trống bên phải. Không tự ngắt dòng bằng tay.

## Khoảng cách và bo góc

- Trang thường dùng thang khoảng cách của Astryx qua `gap` và `padding`. Khoảng cách giữa các phần lớn hơn rõ rệt khoảng cách trong một phần.
- Nội dung nằm trong khung giữa trang, có chiều rộng tối đa. Khung chung là lớp `home-container`, rộng tối đa 72rem.
- Nút, ô tìm kiếm lớn, navbar, cụm nút chọn và nhãn loại tài liệu: dạng viên thuốc. Ô nhập thường bo 14px (`--radius-element`), chữ lùi vào 14px, thẻ Astryx và cửa sổ bo 24px (`--radius-container`), thẻ lớn trên nền gradient bo 28px (`--surface-radius`).
- Phần nằm trong thẻ bo nhỏ hơn thẻ để hai đường cong song song. Gáy sách bo 7px ở đầu.
- Bóng ám tím, lấy từ `--surface-shadow` và `--surface-shadow-raised`, tỏa rộng và nhạt để không có mép cứng. Trong một thẻ không thêm bóng cho phần con.
- Không trang nào được cuộn ngang ở 320px trở lên. Dãy bìa sách và dãy trường cuộn ngang trong khung của nó.
- Bảng và danh sách dài trong khu quản trị cuộn trong khung cao tối đa `--long-list-height`, tên cột đứng yên. Không trải hết ra trang.
- Bảng quản trị dùng lớp `admin-table`: hàng tên cột có nền tím nhạt bo góc, cột chia đều và cố định, số thẳng lề phải. Thông tin phụ (trường, tên tắt) nằm dưới tên, không tách thành cột toàn ô trống. Điện thoại: bảng môn học thành danh sách, bảng số cuộn ngang trong khung.
- Điểm đổi bố cục của trang chủ viết bằng `rem`, để người phóng chữ to nhận bố cục hẹp hơn. Dưới 19.9rem mọi thứ xếp một cột.
- Điện thoại (từ 45rem trở xuống): navbar rộng hết màn hình, thẻ loại tài liệu xếp 2 cột, thẻ tài liệu mới xếp một cột, dãy bìa sách chạy sát mép.

## Điện thoại và cảm ứng

- Kiểm tra bằng giả lập cảm ứng (`pointer: coarse`), không chỉ thu nhỏ cửa sổ: dưới 1024px Astryx dùng khối token riêng cho cảm ứng. Token chữ nào sửa trong theme thì đặt trong `typeTokens` để có ở cả hai khối.
- Vùng bấm tối thiểu 44px, chữ trong ô nhập tối thiểu 16px.
- Nút gửi hay lưu của form rộng hết khung trên điện thoại (`max-sm:w-full`).
- Thẻ và gáy sách thu còn 96% khi nhấn, thẻ còn lún về phía ngón tay. Kiểu `:hover` luôn nằm trong `(hover: hover) and (pointer: fine)`. Vệt xám mặc định của trình duyệt đã tắt ở cả trang, nên phần tử bấm được phải có kiểu nhấn riêng.
- Vùng an toàn: phần nào chạm mép màn hình dùng `--gutter-left`, `--gutter-right`, `--navbar-top` trong `site.css`, không viết lại `env()`.
- Cửa sổ nổi có `maxHeight="var(--card-height)"`: phần dưới bàn phím ảo cuộn được, nút gửi không bị che.
- Ô nhập khai đúng bàn phím: email, số điện thoại, số, đường dẫn. Mã và nickname tắt tự sửa chữ.
- Kính bẻ cong không chạy trên màn hình cảm ứng, chỉ còn kính mờ, vì phải vẽ lại mỗi khung hình khi cuộn.
- Dưới 40rem, navbar chỉ có logo kèm tên VNUDocs, tìm nhanh, chuông và menu. Nút tải lên nằm trong menu, là dòng nền tím duy nhất. Menu rộng bằng navbar, cách navbar 8px, dòng cao 52px, chữ 17px. Trong thẻ đăng nhập các nút rộng bằng nhau. Tìm nhanh co theo bàn phím ảo (`visible-area.ts`).
- Hình ở đầu trang vẫn hiện nhưng thu còn cao 4rem, đứng trong khoảng trống cuối dải màu, không đè chữ.
- Màn hình từ 22.4rem trở xuống: avatar, nhãn điểm và nhãn thưởng trên bục thu nhỏ để tên không gãy từng chữ. Màn hình cảm ứng không hiện câu mời kéo tệp.
- Dãy bìa sách ở trang chủ tan dần ở hai mép màn hình; trên điện thoại thì chạy sát mép, không làm mờ.
- Laptop chỉ tự đổi trang khi đang trên màn hình và dừng hẳn khi có người chạm vào phần mở đầu.

## Nền gradient

| Chỗ | Nền |
| --- | --- |
| Mọi trang | `SoftGradient` `aurora`, phủ cả màn hình, đứng yên khi cuộn (`site-backdrop` trong `SiteShell`) |
| Bảng xếp hạng ở trang chủ | Phần này nằm trên nền chung; riêng thẻ bục là `SoftGradient` `dusk`, chữ trắng, bo góc và có bóng |
| Cả bảng ở `/leaderboard`, khung bên trái ở `/login` | `SoftGradient` `dusk`, chữ trắng |
| Footer | Thẻ trắng bo lớn, ánh xanh và san hô rất nhạt ở góc, chữ mực |

- Trang và từng phần để nền trong suốt, không tự đặt nền riêng. Nhờ vậy không có chỗ hai mảng màu gặp nhau.
- `aurora` chỉ gồm xanh trời, tím và hồng nhạt cùng tông với logo, không thêm màu khác. `SoftGradient` là một lớp ảnh đứng yên. Trên đó `SilkCanvas` vẽ các nếp lụa chảy chậm bằng WebGL (`attach-silk.ts`): vẽ ở cỡ 320px rồi phóng lên, sáng nhẹ quanh con trỏ. Máy không có WebGL thì còn lớp đứng yên; `prefers-reduced-motion` thì không chảy.
- Không cho phần tử cỡ cả màn hình chạy hoạt ảnh CSS lặp mãi: màn 165Hz phải vẽ lại cả trang 165 lần mỗi giây, card đồ họa tích hợp chạy hết công suất và trang bị giật.
- Trang có `.viewer` thì nền còn 45% và đứng yên để không giành mắt với tài liệu.
- `SoftGradient` có `fade` thì trong suốt hẳn trước mép 2px. Không phủ thêm một lớp màu lên trên gradient: ở mức hiển thị 125% và 150% của Windows, chỗ đó lộ thành vạch 1px. Kiểm tra viền thì phải thử ở hai mức này.
- Hạt nhiễu rất nhẹ, chỉ đủ che vệt dải màu.

## Thẻ

Thẻ trên nền gradient dùng chung bốn biến trong `glass.css`: `--surface` (trắng 94% ở trên, nhạt dần còn 72%), `--surface-shadow`, `--surface-shadow-raised` khi rê chuột, `--surface-radius`. Không dùng `backdrop-filter` cho thẻ vì nền phía sau vốn đã mờ.

- `prefers-reduced-transparency` hoặc `prefers-contrast: more` thì thẻ trắng đặc.
- Nút phụ và rãnh của cụm nút chọn là tím 13% trong suốt; mục đang chọn là viên trắng nổi.
- Chữ đặt trên rãnh tím dùng màu chữ chính.

## Nút

- Mỗi nút là một viên mềm: mặt sáng dần lên trên, mép trên bắt sáng, bóng cùng tông tỏa rộng, không có cạnh cứng. Màu và khối nằm trong theme (`raised`, `softShadow`). Phản hồi khi rê và nhấn nằm trong `src/components/motion/controls.css`, dùng chung cho mọi nút Astryx. Trang không tự đặt bóng hay chuyển động riêng cho nút.
- Rê chuột: nút nhấc 2px, bóng tỏa rộng (`--lift`) và một vệt sáng dâng lên bên trong (`--sheen`) trong 320ms. Nhấn: nút thu còn 97%, bóng ép lại. Không có màu chạy theo chuột, chữ đứng yên. Nút chữ không nền chỉ hiện nền mờ.
- Nút tải lên và nút tải xuống chỉ có chữ, không kèm icon.
- Nút bị khóa thì phẳng, không bóng. `prefers-reduced-motion` thì chỉ còn đổi màu và bóng.
- Viên trắng của navbar trượt sang trang vừa mở, không chạy theo con trỏ; cụm nút chọn thì Astryx tự trượt. Dấu mở menu trên điện thoại là hai gạch, mở ra thì chéo lại thành dấu đóng.

## Phần mở đầu trang chủ

- Thứ tự khi vào trang, khoảng 1,8 giây và chỉ chạy một lần: từng chữ của tiêu đề, ô tìm kiếm, laptop mở nắp rồi sáng màn hình, bốn thẻ bung ra. Nét san hô vẽ dưới "góp cho nhau".
- Cuộn xuống thì bốn thẻ tỏa sang hai bên và khối 3D bay lên. Chỉ có trên màn hình rộng và trình duyệt có `scroll()`.
- Khối 3D cầm kéo được bằng chuột, thả ra thì bật về chỗ cũ. Mở thẻ loại tài liệu thì một tờ giấy bay từ thẻ vào laptop; trang cũ tắt hẳn rồi trang mới mới hiện, không lồng chữ. Rê vào chữ của tiêu đề thì chữ nhấc nhẹ.
- Sau laptop là sáu trang sách xòe như nan quạt (`stage-fan`), cùng dáng với hai trang của logo, xòe một lần lúc vào trang rồi đứng yên. Không được đè lên ô tìm kiếm hay chữ. Quầng quanh ô tìm kiếm sáng hơn khi đang gõ.
- Bốn nét vẽ tay (`HeroDoodles`) quanh tiêu đề, trôi ngược chuột, ẩn từ 67.5rem trở xuống. Mèo `CatPeek` vịn mép trên laptop, tai không được chạm ô tìm kiếm.

## Hình minh họa

- SVG nằm trong `src/components/illustrations/`, chỉ dùng token màu. Hình theo môn và loại tài liệu vẽ nét phẳng; mèo, chồng sách, cúp và chậu cây có chuyển sắc nhẹ cho ra khối. Mọi hình, luôn `aria-hidden` vì chữ bên cạnh đã nói đủ.
- `getDocumentIllustration` chọn hình: tên môn khớp quy tắc nào trước thì dùng hình đó, không khớp thì theo loại tài liệu. Có 12 hình theo môn: trí tuệ nhân tạo, xác suất thống kê, triết học và luật, ngoại ngữ, vật lý, hệ điều hành, cơ khí, điện tử, cơ sở dữ liệu, mạng máy tính, giải tích, cấu trúc dữ liệu. Thứ tự quy tắc có ý nghĩa; thêm hình cho môn mới thì thêm luật và test ở đó.
- Hình gốc của 8 hình môn nằm trong `docs/design/art/`. Mèo và hình đầu trang đã vẽ lại, bản đúng là code trong `illustrations/`, tệp cũ trong `art/` chỉ để đối chiếu. Không vẽ thêm hình ngoài bộ này.
- Hình có chuyển sắc lấy id từ `useId` để nhiều hình cùng trang không lẫn nhau. Hình đưa vào ảnh chia sẻ không được dùng hook, nên nhận `id` qua props (`CatSitDrawing`).
- Laptop chỉ là hình (`role="img"`): viền kim loại, camera, bàn phím và bàn di vẽ theo phối cảnh (`LaptopDeck`). Không đặt phần tử bấm được bên trong. Rê chuột hay focus vào thẻ loại tài liệu nào thì laptop mở trang mẫu loại đó.
- Bốn khối 3D ở phần mở đầu ẩn từ 67.5rem (1080px ở cỡ chữ mặc định) trở xuống. Khối không bao giờ che tiêu đề, kể cả khi né chuột.

## Mèo và hình trang trí

Xem đủ bộ tại `/dev/style-guide`. Mèo tam thể màu kem, mảng tím than và san hô, mắt tròn nhỏ, viền tím nhạt mảnh. Mọi tư thế ghép từ cùng bộ phận trong `cats.tsx`. `CatSit` còn dùng cho ảnh chia sẻ nên không dùng hook, màu chỉ là `var(--…)`.

| Hình | Dùng ở |
| --- | --- |
| `CatWalk`, tha giấy | Đầu trang tài liệu mới, màn hình gửi xong |
| `CatPeek`, ló đầu | Mép laptop trang chủ, môn chưa có tài liệu, chỗ trống (`EmptyShelf`), sau tủ tài liệu, mép ô kéo tệp |
| `CatSit`, ngồi | Trang 404, trang lỗi (`MessagePage`), trang đăng nhập |
| `CatSleep`, ngủ | Chân trang, thẻ vàng ở trang chủ |
| `CoursesBanner`, `SearchBanner` (`search-banner.tsx`), `LeaderboardBanner` | Đầu trang môn học, tìm kiếm, bảng xếp hạng |

- Hình đầu trang đặt qua `art` của `PageBanner`, nằm góc phải và ẩn dưới 67.5rem, trừ mèo ở trang tài liệu mới thì thu nhỏ và đi dưới bộ lọc. Hình không được che chữ, bộ lọc hay ô tìm kiếm: phần nào vướng thì xuống dòng, không thu hình đè lên.
- Sách trang trí dùng `ShelfBooks`, đổi cỡ bằng `--book-scale`. Khối cong của gáy là `--spine-light` trong `courses.css`.
- Chân trang cùng nền sáng với cả trang, là một thẻ trắng bo lớn, sách và mèo đứng trên mép thẻ, không có dải chuyển sang màu tối, không có chữ VNUDocs cỡ lớn. Sách và mèo trên kệ ẩn ở trang chủ, `/login`, `/upload`, `/settings`, trang xem tài liệu, trang pháp lý, hồ sơ tranh chấp và khu quản trị; trang chủ còn hàng sách.

## Dãy bìa sách và các phần của trang chủ

- `CourseDeck`: một vòng sách, cuốn ở giữa quay mặt ra và to hơn, các cuốn hai bên nghiêng đi. `attach-deck.ts` lo lò xo, kéo, lướt ngang và phím mũi tên; tư thế từng cuốn tính ở `src/lib/deck.ts`. Bật giảm chuyển động thì đổi cuốn ngay, không trượt.
- Chỉ môn đã có tài liệu mới lên dãy. Mỗi lần vào web rút ngẫu nhiên 15 môn, đi trái hay phải cũng chỉ vòng lại 15 môn đó. Ít hơn 4 môn thì bày đứng yên, chưa có môn nào thì hiện trạng thái trống. Hai nút mũi tên ôm dãy chấm ngay dưới cuốn ở giữa, không đè lên sách; không có nút đổi bộ. `pickCourses` bảo đảm hai cuốn cạnh nhau không trùng màu. Nút "Xem cả ... môn" ghi tổng số môn thật, môn chung chỉ tính một lần.
- "Vừa được duyệt" có 3 thẻ: một thẻ lớn bên trái, hai thẻ ngang bên phải. Cả thẻ là một liên kết. Nhãn "Dữ liệu mẫu" đặt chung cho cả phần, nên từng thẻ không lặp lại tiền tố.
- Nút dẫn sang trang đầy đủ ở mọi phần dùng lớp `more-link`, đặt trong `home-actions` bên phải tiêu đề.
- Bảng xếp hạng: bục và hạng 4, 5 nằm chung một bảng để đọc liền từ hạng 1 xuống. Số to trên bục là hạng, nhãn trắng dưới số là tiền thưởng, điểm nằm trong nhãn dưới tên. Bục có mặt trên nhìn hơi từ trên xuống, chân tan vào nền. Chiều cao bục đi theo hạng. Thẻ vàng bên cạnh nói cách tính điểm.
- Rê chuột: thẻ có `data-tilt-card` nhấc lên và nghiêng theo chuột (`attach-tilt.ts`), thẻ tài liệu nổi lên và giấy bên trong trồi lên, bìa sách mở ra và giấy kẹp trồi lên. Tắt khi `prefers-reduced-motion`.
- Rê chuột vào người trên bục hay trong bảng thì avatar chỉ to lên tại chỗ, không xoay, không trượt.

## Môn học và tài liệu

- Một môn luôn cùng một màu ở gáy sách, bìa sách và chồng sách: `getBookSpine` chọn màu, lớp `book-tone-*` trong `courses.css` giữ màu nền, màu gáy và màu chữ.
- Bìa sách có một trong bốn họa tiết `book-motif-*`, tính cố định theo môn.
- `SchoolTag`: logo và mã trường đứng cạnh tên môn hay tài liệu ở mọi danh sách. Môn chung ghi `VNU`. Hàm `getCourseSchool` quyết định mã.
- `SchoolShelfPicker` ở `/courses`: dãy ô chọn một trường, đứng đầu là "Tất cả" rồi "Môn chung", mỗi ô ghi số môn. Chọn một trường thì hiện môn riêng và môn chung trường đó có dạy. Danh mục có một hàng cho mỗi trường của môn chung; `mergeCommonCourses` gộp lại thành một. Đây là bộ lọc duy nhất của trang, không lọc theo năm học.
- Ảnh của tài liệu luôn dùng `DocumentCover`, ở thẻ, danh sách và "Cùng môn này": trang đầu nằm trên hai tờ giấy, khung cắt phần dưới của trang. Có `previewUrl` (ảnh chụp trang đầu, căn mép trên) thì hiện chính tài liệu, chưa có thì vẽ tạm một trang. Nền theo màu của môn; danh sách nhiều tài liệu cùng môn (`isByType`) thì theo loại. Loại Slide dùng trang ngang.
- `BookCover`: bìa sách đứng của môn đã có tài liệu. Giấy khổ gần bằng bìa kẹp giữa bìa trước và bìa sau, lòi ra ở mép trên: số tờ bằng số tài liệu, từ 1 tới tối đa 5. Cỡ `large` nghiêng 5 độ, là hình trang trí đầu trang môn học và ẩn từ 45rem trở xuống.
- `BookPile`: chồng sách nằm của môn chưa có tài liệu, mỗi cuốn một liên kết. Ở trang tìm kiếm có `documentCounts`: mỗi cuốn một hàng, to hơn, ghi số tài liệu. Tên dài thì sách dày thêm, không cắt chữ.
- `DocumentRow`: một tài liệu trong danh sách trên nền trắng. Danh sách ghi "Dữ liệu mẫu" một lần, tên tài liệu bỏ tiền tố "[Mẫu]" bằng `stripSamplePrefix`.
- Danh sách gồm nhiều môn thì `DocumentRow` bật `hasCourse` để ghi tên môn, nhãn nút "Tải xuống" cũng đọc tên môn. Trên điện thoại chữ phụ rộng hết dòng, mỗi ý một dòng, rồi tới một hàng gồm số vote và nút "Tải xuống".
- `PageBanner`: dải gradient đầu trang, thấp hơn phần mở đầu của trang chủ.
- Thẻ kẹp hồ sơ chọn loại: Tất cả, Đề thi, Slide PDF, Lab/Code. Ghi chú không có thẻ riêng, vẫn hiện trong "Tất cả". Số trên thẻ là số tài liệu sẽ thấy khi bấm. Trên điện thoại hàng thẻ cuộn ngang và mờ ở mép phải khi còn thẻ; kỳ học và cách sắp xếp nằm trong ngăn kéo.
- Trang danh sách hiện 6 môn đầu ở mỗi nhóm, nút "Xem tất cả N môn" mở hết. Đang gõ tìm thì hiện đủ.
- Rê chuột thì sách trong chồng trượt ngang 14px. Không hiện dần khi cuộn.
- Khung chờ dùng `LoadingCopy`: chính nội dung sắp hiện nhưng bị che, nên trang không nhảy. Trang có `PageBanner` cao ít nhất một màn hình để footer không nhảy lên khi kết quả trống.

## Tài khoản

- `/login`, `/onboarding`, `/account-locked` nằm trong nhóm `(auth)`, vẫn có navbar và footer, đặt `noindex`. Kiểu dáng ở `src/components/account/account.css`.
- `/login`: một khung hai nửa. Bên trái là góc thư viện buổi tối (`LoginScene`): kệ sách, mèo, cửa sổ có trăng và ba việc cần tài khoản. Bên phải là thẻ đăng nhập. Từ 53.75rem trở xuống, góc thư viện thành dải hình phía trên. Nút "Tiếp tục với Google" có logo Google trên nền trắng.
- `LibraryCard`: "Thẻ thư viện" viền tím, ruột trắng, gồm avatar, nickname, trường, khoa và khóa. Ô chưa điền thì hiện chữ gợi ý. Dùng ở `/onboarding` và tủ tài liệu.
- `LockedCard`: khóa vĩnh viễn thì đổi tiêu đề và không ghi ngày mở lại.
- `fact-list` (`site.css`): danh sách tên và giá trị, mỗi dòng một cặp, viết bằng `dl`.
- Tính năng cần tài khoản gọi `useAccountGate`: khách thấy thẻ mời đăng nhập, tài khoản bị khóa sang `/account-locked`, chưa thiết lập xong thì sang `/onboarding`. Mọi liên kết đăng nhập mang theo `?next=` là trang hiện tại, đọc lại bằng `getSafeNext`.
- Chọn trường bằng một ô chọn, trên điện thoại danh sách mở từ đáy màn hình. Chọn trường xong mới chọn được khoa, danh sách khoa đi theo trường (`src/lib/faculties.ts`); đổi trường thì khoa bị xóa. Riêng đơn vị khác thuộc VNU tự gõ tên khoa.
- Biểu mẫu: không khóa nút gửi. Bấm gửi khi thiếu thì báo lỗi ngay tại ô và focus vào ô lỗi đầu tiên, lỗi mất khi sửa đúng.

## Tải lên, tủ tài liệu, cài đặt

- Ba trang bọc trong `RequireAccount`: khách sang `/login`, chưa thiết lập xong sang `/onboarding`. Tài khoản bị khóa vẫn mở được `/library` và `/settings`. Quy tắc nằm ở `account-access.ts`.
- Đổi tại chỗ thì lưu ngay và báo bằng `useToast`. Bỏ lưu có nút "Hoàn tác". Việc không làm lại được thì hỏi trước bằng `ConfirmDialog`.
- `ConfirmDialog`: nút chính ghi đúng việc sẽ làm, nút kia là giữ nguyên. Nút xóa dùng `variant="destructive"`, nút mở cửa sổ đó dùng `variant="caution"`. Đóng xong thì focus về nút đã mở.
- Trạng thái tài liệu luôn có chữ: Chờ duyệt, Đã duyệt, Bị từ chối, Tạm ẩn, Đã gỡ.
- Ô hồ sơ (`profile-fields.tsx`) dùng chung cho `/onboarding` và `/settings`.
- "Tải dữ liệu của tôi" xuất một tệp JSON, tài khoản bị khóa vẫn dùng được. Nội dung tệp dựng ở `src/lib/account-export.ts`.
- `/upload` và `/settings` giữ trơn, không hình trang trí. Mèo chỉ hiện sau khi gửi xong.
- Khu tải lên nhận cả kéo thả và nút chọn tệp. Ảnh sắp được bằng kéo và bằng nút lên, xuống.

## Tài liệu mới

- `/new-documents`: mỗi tháng duyệt là một hàng thẻ, tính theo giờ Việt Nam (`groupByApprovedMonth`). Chỉ hiện 3 tháng gần đây nhất có tài liệu, mỗi tháng tối đa 4 môn, mỗi môn một tài liệu mới nhất (`getLatestPerCourse`).
- Hàng thẻ đứng yên, thẳng hàng. Không treo, không nghiêng, không rung. Rê chuột hay focus thì chỉ thẻ đó nổi lên.
- Cả thẻ là một liên kết.
- Lọc loại bằng `?type=`, chỉ lọc trong 3 tháng đang hiện. Không có nút xem thêm.

## Trang pháp lý

- `/terms`, `/privacy`, `/guidelines`, `/takedown-policy` đọc `docs/legal/*.md` lúc build (`legal-documents.ts`), không chép chữ sang TSX. Khối ghi chú nội bộ trong comment HTML bị bỏ trước khi hiện, có test giữ quy tắc này.
- Chỗ chưa điền dạng `[...]` hiện nguyên văn và tô vàng. Không tự điền; `listPlaceholders` liệt kê.
- Mục lục, neo theo từng mục, thanh thẻ chuyển giữa 4 văn bản. Không có khối tóm tắt. Màn hình hẹp thì mục lục gập lại, và mỗi hàng của bảng thành một khối dọc có ghi tên cột.
- Bảng rộng cuộn trong khung của nó. Khi in chỉ còn chữ của văn bản.
- Chân trang nhắc ngắn gọn: tài liệu tổng hợp từ nhiều nguồn, VNUDocs chỉ là bên đứng giữa, người đăng tự chịu trách nhiệm. Sửa ý này thì sửa cả `docs/legal/*.md`.
- Chỗ xin đồng ý hay cam kết chỉ có các ô tick và link đọc văn bản, không có đoạn tóm tắt phía trên.
- `TERMS_VERSION` phải khớp phiên bản ghi trong văn bản, có test. Đổi phiên bản thì thêm migration khai vào `consent_versions` và chạy nó trước khi phát hành, nếu không sẽ không ai đồng ý lại hay tải lên được.

## Gỡ bỏ và tranh chấp

- `/takedown`: chưa có API nên biểu mẫu chỉ chạy ở môi trường phát triển, bản production hiện hướng dẫn gửi email (`EmailGuide`). Không bao giờ thu thông tin rồi bỏ đi.
- Hồ sơ bản quyền được chuyển cho người đăng: câu này đứng ngay trước phần thông tin cá nhân.
- `TakedownTimeline` là tiến trình dùng chung cho người đăng và quản trị viên. Chấm đặc là đã xong, chấm rỗng là chưa.
- Hồ sơ của cơ quan nhà nước: hạn 24 giờ, kiểm tra xong là gỡ hẳn, người đăng không phản đối được. Tiến trình và nút đều nói rõ điều này.
- Phản đối không hợp lệ: chỉ gỡ hẳn được khi đã hết hạn phản đối và phải ghi lý do. Người đăng đọc được lý do đó.
- `/library/disputes/[id]`: trên điện thoại hạn phản đối nằm trước biểu mẫu.
- Các hạn (24 giờ, 72 giờ, 10 ngày làm việc) tính ở `src/lib/takedown.ts`. Danh sách ngày lễ `publicHolidays` còn trống, phải bổ sung trước khi chạy thật.

## Bảng thông báo

- Mở từ chuông trên navbar, mã ở `src/components/notices/`. Chuông màu vàng bơ, có số tin chưa đọc (quá 9 thì ghi "9+"), rung một lượt khi bấm. Không tự rung lúc đứng yên.
- Bảng mở giữa màn hình. Màn hình rộng: tên bảng, hai mục và nút đóng cùng một hàng, hai mục đứng chính giữa. Điện thoại: tên bảng ở trên, hai mục rộng bằng danh sách bên dưới. Tên tin chạy hết chiều ngang, ngày chạm lề phải.
- Hai thẻ: "Từ VNUDocs" ai cũng xem được, "Của bạn" cần đăng nhập, khách thấy nút đăng nhập ngay trong bảng.
- Màn hình rộng: danh sách bên trái, nội dung bên phải. Điện thoại: danh sách trước, bấm vào mới sang nội dung, quay lại thì focus về đúng tin vừa xem. Vuốt ngang để đổi mục, đang đọc tin thì vuốt sang phải để về danh sách (`use-swipe.ts`).
- Nội dung có ảnh hoặc video thì nằm trên, chữ nằm dưới. Nhiều ảnh thì vuốt ngang hoặc bấm mũi tên. Không có ảnh thì tiêu đề nằm trên dải màu theo loại tin.
- Lượt upvote gộp theo bài: "5 người đã upvote ...", không báo từng lượt.

## Khu quản trị

- Lề trái, lề phải thẳng với chân trang và các trang khác (nội dung rộng nhất 72rem). Khung chờ giữ sẵn một màn để chân trang không nhảy.
- Giữ trơn: thẻ trắng, không hình, không nghiêng, không chuyển động trang trí.
- Trang tổng quan: dải chào, bốn thẻ việc cần làm, danh sách theo độ gấp, người truy cập, rồi số liệu của kho (`src/components/admin/stats.tsx`, `charts.tsx`). Chỉ hiện số đếm thật từ `/api/admin/stats`, không ước tính.
- Màu loại tài liệu trong biểu đồ đi theo thứ tự Lab/Code tím, Đề thi san hô, Slide PDF xanh, Ghi chú nâu vàng; đã kiểm cho người mù màu theo đúng thứ tự này. Màu luôn kèm chữ và số. Biểu đồ theo tuần có bảng số liệu và dùng được bằng phím mũi tên.
- `AdminNav` là thanh mục chung, chia nhóm và ghi số việc đang chờ. Từ 64rem là cột trái đứng yên khi cuộn; hẹp hơn là một nút, bấm mới mở.
- Mỗi thẻ biểu đồ nói một ý, câu ngắn dưới tên thẻ nêu luôn con số chính. Cột chỉ một màu, cột cao nhất đậm hơn và có số trên đầu; quá 31 ngày thì gộp bảy ngày một cột. Biểu đồ phụ nằm trong `MoreCharts`, bảng số nằm trong `DataTable`, đều đóng sẵn.
- Lưới biểu đồ (`chart-grid`) tự giãn đầy hàng, không để ô trống.
- `admin-chip` nói trạng thái bằng chữ, màu chỉ nhấn thêm: đỏ là quá hạn, san hô là gấp, vàng là sắp tới hạn, xám là chờ.
- Nút chỉ hiện khi trạng thái cho phép (`getAllowedActions`). Riêng "Gỡ hẳn" khi còn hạn phản đối thì khóa và ghi lý do bên dưới.
- Số giấy tờ che sẵn, bấm mới hiện, đổi hồ sơ thì tự che lại.
- Mục đang chọn nằm trên URL. Xong một bài thì chuyển sang bài kế, focus vào tiêu đề và báo cho trình đọc màn hình.
- `assertAdminArea` là chỗ duy nhất kiểm tra ở server; bản production trả 404 cho tới khi có kiểm tra quyền thật.

## Trang xem tài liệu

- Nền gradient lùi lại và đứng yên, chỉ navbar là kính. Cột trái là `DocumentViewer`, cột phải 340px là hai thẻ trắng và nút báo cáo. Từ 67.5rem trở xuống còn một cột, thẻ tải xuống, vote và lưu nằm ngay dưới tiêu đề.
- `DocumentViewer` lo chuyển trang, thu phóng 50% đến 200% và toàn màn hình. Ở 100% cả trang nằm vừa trong khung, phóng to thì cuộn trong khung. Markdown và code không có số trang.
- Nguồn tệp chỉ lấy ở `src/lib/document-file.ts`: khi có API thì thay ở đó. Dữ liệu mẫu dùng ba tệp trong `src/lib/data/mock/files`, số trang trên trình xem đọc từ tệp thật.
- PDF.js và highlight.js chỉ tải khi mở trang xem. Worker, font và wasm nằm trong dự án; nâng `pdfjs-dist` thì chép lại `public/pdfjs`, test sẽ báo nếu quên.
- Mỗi lần chỉ vẽ trang đang xem và trang kế. Chữ của trang PDF nằm trong một lớp ẩn cho trình đọc màn hình.
- Phím mũi tên sang trang khi chưa chọn gì hoặc đang ở trong trình xem, không chạy khi đang gõ. Bấm vào số trang để nhập trang cần tới.
- Điện thoại: vuốt ngang sang trang, chụm hoặc chạm đúp để phóng to, đang phóng to thì kéo để di chuyển. Khung cao tối đa 75svh để còn chỗ cuộn trang web. Khung rất hẹp thì ẩn hai nút thu phóng.
- Trình duyệt không có toàn màn hình (iPhone) thì trình xem phủ kín trang và khóa cuộn phía sau.
- Mọi lỗi (mất mạng, không thấy tệp, tệp hỏng, có mật khẩu, không xem được) đều có câu giải thích và lối đi tiếp: thử lại hoặc tải xuống.
- Màu code lấy từ token `--vnudocs-*`, không dùng theme của highlight.js.
- Vote và lưu đang bật có viền mực và nền màu: upvote tím dâng từ dưới lên, downvote đỏ mận đổ từ trên xuống, lưu vàng. Vừa bấm thì mũi tên bay khỏi nút rồi vòng lại, vài mảnh nhỏ bung ra (`burst.ts`), số cũ trượt đi cho số mới vào (`RollingNumber`). Tải xong thì nút tải hiện dấu tích và "Đã tải" trong khoảng 2 giây. Nút lưu đổi cả chữ ("Đã lưu") và hình (dấu trang tô đặc). Tài liệu của chính mình thì nút vote bị tắt, vẫn thấy số, kèm một dòng lý do.
- `RelatedDocuments`: tối đa 4 thẻ, không có tài liệu nào thì ẩn cả phần.

## Tìm kiếm

- Từ khóa, loại, kỳ học, trường và cách sắp xếp nằm trên URL: `/search?q=&type=&term=&school=&sort=`. Giá trị mặc định không ghi lên URL. Tìm từ khóa mới thì bỏ các bộ lọc cũ.
- `getSearchHeading`: tiêu đề và số đầu trang đi theo bộ lọc, luôn bằng số trong danh sách. Không có từ khóa thì tiêu đề là tên bộ lọc. Từ khóa chỉ nêu một lần, ở tiêu đề, cắt sau 2 dòng; ô tìm kiếm giữ đủ từ khóa.
- `getSearchList` và `courseList` trong `document-filters.ts` khai báo mỗi trang lọc được loại nào, sắp xếp được kiểu nào.
- `DocumentFilterGroups`: mỗi nhóm chọn một mục, số cạnh mục là số tài liệu sẽ thấy khi bấm. Màn hình rộng nằm bên trái, từ 67.5rem trở xuống nằm trong `FilterSheet`.
- Danh sách dài dùng `useShowMore`: nút "Xem thêm" ghi số mục sắp hiện, bấm xong focus tới mục mới đầu tiên.

## Trang bảng xếp hạng

- Bục và danh sách nằm chung một bảng (`Board`) trên cùng một nền tối, không có đường nối hai màu, để đọc liền từ hạng 1. Từ 75rem trở lên bục có 5 người, hẹp hơn thì 3 người và hạng 4, 5 đứng đầu danh sách. Hạng 1 có vương miện, avatar to và đèn rọi; hạng 4, 5 lùi lại với avatar nhỏ và bục tím trong. Bậc cách nhau ít nhất 1.75rem và nhãn "Bạn" đè lên avatar, để người hạng dưới không bao giờ cao hơn hạng trên. Thẻ vàng cách tính điểm ở bên phải, từ 60rem trở xuống nằm dưới bảng.
- Thưởng mỗi kỳ (hai quý): hạng nhất 100.000đ, nhì 50.000đ, ba 10.000đ, tính theo thứ hạng lúc hết kỳ. Số tiền khai một chỗ ở `getRankingRewards` trong `src/lib/scoring.ts`, bắt đầu từ nửa cuối năm 2026; kỳ trước đó không hiện thưởng. Thẻ trắng `RewardCard` đứng trên thẻ cách tính điểm: mỗi mức thưởng là một tấm vé, cuống vé ghi hạng, rê chuột thì cuống nhích ra như sắp xé, không xoay.
- Mỗi người một hạng. Bằng điểm thì ai đạt số điểm đó trước đứng trên. Bảng có tối đa 100 người, mở trang thấy 20 người, nút "Xem đủ N người" mở hết.
- Người đang xem ở ngoài phần đang hiện thì có dòng riêng ở cuối bảng, ghi đúng hạng. Chưa có điểm thì hạng là "??" (`useOwnStanding`). Bên dưới ghi còn thiếu mấy điểm để vượt người ngay trên.
- Kỳ nằm trên URL: `/leaderboard?term=2027-2`. Một kỳ thì ẩn phần chọn, 2 hoặc 3 kỳ là nhóm nút, từ 4 kỳ là ô chọn.
- Quản trị viên có nút "Tài liệu" dưới điểm trên bục và ở cuối mỗi dòng, mở `UserDocumentsDialog` (dùng chung với trang tài khoản). Người khác không có nút và không tải phần này. Số liệu trong cửa sổ tính mọi kỳ, danh sách dài thì cuộn trong khung.
- Nhãn "Bạn" (`you-tag`) đánh dấu người đang đăng nhập, dòng của họ có nền vàng nhạt. Trên điện thoại tên trường nằm dưới nickname.

## Chuyển động

- Chỉ đổi `transform`, `translate`, `rotate`, `scale` và `opacity`. Đường cong vào là `--ease-enter`. Không thêm thư viện.
- Vào trang: chữ, ô tìm kiếm, laptop, rồi bốn thẻ bung ra. Phần dưới dùng `Reveal`, hiện một lần khi cuộn tới; không có JavaScript thì nội dung vẫn hiện.
- Chuột trong phần mở đầu (`attach-stage.ts`): thẻ trôi ngược chuột, khối 3D né chuột và treo trên lò xo, laptop nghiêng theo. Chỉ chạy với chuột thật.
- Mỗi trang có một trò riêng, không lặp lại kiểu của trang khác (bảng dưới). Mã dùng chung nằm trong `src/components/motion/`, đặt một lần bằng `PagePlay` ở khung trang.
- Gắn `data-poke`, `data-tilt-card`, `data-gaze` bằng các hằng trong `play-props.ts`: mã chuyển động có thể ghi style trước khi React hydrate, nên phần tử phải có `suppressHydrationWarning`. Hình `data-poke` bấm hay chạm được: `attach-play.ts` gắn `data-poked` 1,5 giây để CSS chạy, giá trị `confetti` thì tung thêm giấy vụn. Chỉ dùng cho hình `aria-hidden`, không dùng cho việc cần làm thật.
- Hàng tài liệu, bìa sách và dòng xếp hạng trồi lên theo nhịp cuộn bằng `animation-timeline: view()`; trình duyệt chưa có thì hiện sẵn. Màn hình cảm ứng không có rê chuột nên dùng `attach-enter.ts`: cuộn tới đâu thẻ bật vào tới đó một lần, cột trái từ bên trái, cột phải từ bên phải, rồi giấy trong thẻ xòe ra. Danh sách mới thì thêm vào `ITEMS`. Tiêu đề đầu trang trồi lên một lần.
- Rê chuột vào thẻ tài liệu thì trang đầu được rút lên, hai tờ sau xòe ra. Không phóng to thu nhỏ ảnh lấp kín khung bằng đường cong nảy: có lúc ảnh nhỏ hơn khung và lộ viền.
- Mắt mèo `data-gaze` nhìn theo chuột, hàng sách `data-wave` nhấc lên quanh chuột mà không bị kéo giãn. Trên điện thoại hai thứ này theo ngón tay, nhấc tay 0,9 giây thì về chỗ cũ. Sách ở chân trang được đặt xuống kệ từng cuốn, mèo giật mình rồi ngủ tiếp.
- Chuyển động lặp mãi chỉ có ở nền lụa, khối 3D bồng bềnh và hình trang trí nhỏ (chớp mắt, vẫy đuôi, thở, chữ z, sao nhấp nháy). Thứ gì lớn mà lặp mãi thì chạy theo nhịp chung 30 khung hình mỗi giây (`ticker.ts`), không dùng hoạt ảnh CSS vô hạn. Chữ và nút không tự chuyển động.
- Nét bút san hô vẽ ra dưới tiêu đề đầu trang và tiêu đề các phần ở trang chủ, một lần. Trang pháp lý không có.
- Trang đọc tài liệu và pháp lý không có chuyển động trang trí. Ở quản trị, thẻ và cột biểu đồ chỉ dâng lên một lần khi mở trang.
- Mọi chuyển động tắt khi `prefers-reduced-motion`.

| Trang | Trò riêng |
| --- | --- |
| Trang chủ | Dãy bìa sách xoay theo lúc lướt. Máy bay giấy bay ngang khi cuộn tới "Vừa được duyệt". Mèo ngủ trên nút trong thẻ vàng, bấm thì tỉnh |
| Môn học | Rê chuột thì bìa sách mở ra. Bấm chồng sách thì sách xô nhau, mèo tỉnh dậy |
| Trang môn | Bấm cuốn lớn thì giấy bật lên |
| Tài liệu mới | Mèo đi theo chuột, không có chuột thì tự đi dạo (`attach-walker.ts`). Thẻ không tự chuyển động |
| Tìm kiếm | Kính lúp rà theo chuột, chữ dưới kính phóng to (`attach-lens.ts`); khung hình chứa đủ hai tờ giấy, kính ra ngoài khung vẫn hiện cả cán. Hình của dòng đang rê nhấc lên |
| Bảng xếp hạng | Mỗi cột cùng người đứng trên trồi lên từ dưới sàn nên hạng 1 luôn cao nhất. Lên tới nơi thì vương miện rơi xuống, điểm chạy từ 0 (`PointCount`, chỉ bằng CSS), nhãn thưởng bật ra, vệt sáng quét qua. Tia sáng xoay chậm sau hạng 1, sao nhấp nháy, dải nền của từng dòng dài theo điểm. Bấm cúp hay avatar hạng 1 thì tung giấy vụn, avatar khác thì to lên rồi về chỗ |
| Tủ tài liệu | Mèo trốn sau tủ, rê hay chạm thì thụt xuống. Thẻ thư viện nghiêng và có vệt sáng |
| Tải tài liệu lên | Mèo ngóng ở mép ô kéo tệp, thấy tệp thì rướn lên. Gửi xong tung giấy vụn |
| Đăng nhập, chân trang | Hàng sách nhấp nhô quanh chuột, bấm thì gợn sóng |
| 404, lỗi | Mèo nhìn theo chuột, bấm thì nghiêng đầu |

## Hành vi chung

- Trang không nảy khi kéo quá đầu hay cuối (`overscroll-behavior-y: none`).
- Không bôi đen và không chép được chữ trên trang (`user-select: none` ở `body`). Ô nhập vẫn chọn, chép, dán bình thường.
- Navbar: trang hiện tại nằm trên viên nền trắng đứng yên. Rê chuột sang mục khác chỉ hiện nền mờ ngay tại mục đó, không có gì chạy theo chuột. Mục mới trong navbar dùng lớp `nav-tab nav-item`.
- Không hiện gợi ý phím tắt trên giao diện.

## Kính

Dùng component `Glass` hoặc lớp `glass` cho component Astryx đã có sẵn khung (hộp thoại, menu, tìm nhanh). Mã nằm trong `src/components/glass/`.

| Loại | Dùng cho | Lớp trắng |
| --- | --- | --- |
| `lens` | Navbar | 56% |
| `lens` với `isDense` | Menu | 85% |
| Kính mờ, lớp `floating-card` | Thẻ đăng nhập, tìm nhanh, báo cáo | 85% |
| `frost` | Thẻ đặt trên gradient | 58% |
| `frost` với `isDense` | Ô tìm kiếm lớn | 85% |

- Không dùng kính cho thẻ, bảng, ô nhập thường, nút hay footer: thẻ theo mục "Thẻ". Ở trang đọc tài liệu, upload và quản trị, chỉ navbar và cửa sổ đang mở là kính.
- Mỗi màn hình có tối đa hai kính `lens`: navbar và một lớp nổi đang mở.
- Thẻ đăng nhập và tìm nhanh cùng dùng lớp `floating-card` (`site.css`): rộng 640px, hiện trong 280ms và ẩn trong 180ms, nền tối mờ theo. Không gắn kính bẻ cong vào hai thẻ này, vì tính lại hình bẻ cong giữa lúc mở làm chuyển động bị khựng. Thẻ nổi mới cũng dùng lớp này. Mọi thẻ nằm giữa phần màn hình không bị bàn phím che; riêng tìm nhanh neo phía trên để ô nhập không nhảy khi kết quả thay đổi.
- Không lồng kính trong kính, vì kính bên trong không lấy được nền phía ngoài. Menu và cửa sổ nổi phải ở top layer.
- Chữ trên navbar và thẻ `frost` luôn là màu chữ chính. Màu chữ phụ chỉ dùng trên lớp trắng 85%, và không dùng trên dòng đang được chọn. Không giảm lớp trắng nếu chưa tính lại tương phản với nền đen phía sau.
- Ánh sáng trên thẻ `frost` theo chuột, dùng chung một bộ lắng nghe trong `pointer.ts`. Không đặt `will-change`.

Mức dự phòng, từ đầy đủ đến đơn giản:

1. Trình duyệt nhân Chromium: mép kính bẻ cong nội dung phía sau.
2. Safari, Firefox, mọi trình duyệt trên iOS, và lần vẽ đầu tiên: kính mờ thường.
3. `prefers-reduced-transparency` hoặc `prefers-contrast: more`: nền trắng đặc, viền rõ.

## Trạng thái component

- Nút: thường, rê chuột, nhấn, focus, bị tắt, đang xử lý. Mỗi khu vực chỉ có một nút mực. Nút tím (`variant="search"`) chỉ cho tìm kiếm.
- Vòng focus màu mực, trên nền tối là trắng, dày ít nhất 2px, hiện ngay, không bao giờ bị ẩn.
- Mỗi vùng dữ liệu có đủ bốn trạng thái: đang tải, trống, lỗi, có dữ liệu. Trạng thái trống nói rõ bước tiếp theo.
- Bộ lọc ở trang thật được lưu trên URL.
- Chuyển động của component chỉ để báo thay đổi trạng thái. Chuyển động trang trí theo mục "Chuyển động".
- `UserAvatar` có bốn cỡ 32, 48, 72, 96. Chưa có trường thì không gắn logo. Không có ảnh hoặc ảnh lỗi thì hiện ký tự trên nền pastel cố định theo id.
- `DocumentTypeTag` luôn có chữ, lấy từ `src/lib/labels.ts`.

## Logo VNUDocs

Hai trang sách mở ra như hai lá mầm: tài liệu được góp thì kho lớn lên. File gốc nằm trong `docs/design/logo/`, trên trang dùng component `Logo`.

- Ba kiểu: `default` trên nền sáng, `dark` trên nền tối, `mono` một màu theo chữ xung quanh.
- Cỡ nhỏ nhất 16px. Khoảng trống quanh logo ít nhất bằng 1/4 chiều cao logo.
- Không xoay, không đổi màu, không thêm bóng, không đặt sát logo trường hay logo ĐHQGHN. Riêng logo trên navbar: rê chuột thì hai trang sách lật mở một lượt (`hasLeaves`), rồi về đúng hình gốc.

## Logo trường

- Luôn dùng `SchoolBadge`, file gốc nằm trong `public/schools/`.
- Không vẽ lại, đổi màu, bóp méo hay cắt logo. Logo nằm trọn trong vòng tròn trắng viền mảnh.
- Không sửa file trong `public/schools/`: không ghi đè, nén, cắt, đổi cỡ, đổi tên, đổi định dạng hay tạo lại. Không vẽ logo bằng SVG hay CSS, không dùng filter, blend, opacity. Chỉ đổi kích thước hiển thị, giữ tỉ lệ bằng `object-contain`, qua `next/image` với `sizes` đúng cỡ.
- Nền vòng tròn luôn trắng vì vài logo có phần trong suốt. Logo có góc phải thu nhỏ để không chạm vòng tròn.
- 13 lựa chọn, theo thứ tự trong `schools` ở `src/lib/labels.ts`: UET, HUS, USSH, ULIS, UEB, UEd, VJU, UMP, UL, HSB, IS, SIS, rồi "Đơn vị khác thuộc VNU" luôn đứng cuối. `schoolLabels` là nhãn ngắn, `schoolNames` là tên đầy đủ, chữ thay thế của logo dùng tên đầy đủ.
- Ô chọn trường dùng `schoolOptions`: logo, nhãn ngắn và tên đầy đủ.
- Đơn vị khác thuộc VNU dùng logo ĐHQGHN (`vnu.png`), theo cùng quy tắc. Tên trường luôn có chữ ở gần đó.
- Không đặt logo trường hay logo ĐHQGHN ở navbar và footer.
- Logo chỉ cho biết người dùng thuộc trường nào. Không đặt logo ở chỗ khiến người xem hiểu là trường bảo trợ trang.

## Ảnh khi chia sẻ liên kết

- `createShareImage` vẽ ảnh 1200 x 630 cho trang chủ, môn học và tài liệu: nền gradient, logo, tên và hình có sẵn. Ảnh trang chủ dùng logo lớn (`isLogo`), không dùng mèo. Ảnh tài liệu ghi tên, loại và môn, không ghi người đăng.
- Màu đọc từ theme qua `getToken`. Hình đưa vào ảnh phải là SVG không dùng hook; chữ trong SVG bị bỏ.
- Font trong `assets/fonts`, đủ dấu tiếng Việt.

## Câu chữ

- Tiếng Việt, ngắn, nói thẳng. Viết hoa chữ đầu câu.
- Nút bắt đầu bằng động từ: "Tải tài liệu lên", "Xóa bộ lọc".
- Lỗi nói chuyện gì xảy ra và cách sửa, không đổ lỗi cho người dùng.
- Dữ liệu mẫu phải ghi rõ là mẫu.
- Không hứa thứ hạng hay điểm chắc chắn có. Tài liệu được duyệt mới có điểm, và bảng xếp hạng chỉ hiện người đã chọn tham gia.
- Mỗi việc chỉ có một tên:

| Dùng | Nghĩa | Không dùng |
| --- | --- | --- |
| Tải tài liệu lên | Gửi tài liệu cho kho | Đăng tài liệu, Upload |
| Tải xuống | Lấy file về máy | Tải về, Download |
| Môn học | Một môn trong chương trình; "môn" khi đi kèm số đếm | Học phần, Khóa học |
| Tài liệu mới | Tài liệu vừa được duyệt | Mới nhất, Vừa đăng |
| Bảng xếp hạng | Xếp người góp theo điểm từng kỳ | Leaderboard, Top |
| Đăng nhập | Vào bằng email VNU | Sign in |
| Quản trị viên | Vai trò | Admin |
| Quản trị | Mục menu dẫn vào khu quản trị | Admin |
| Tạm ẩn | Tài liệu không hiện công khai trong lúc xử lý | Khóa bài |
| Gỡ hẳn | Gỡ vĩnh viễn, không khôi phục được | Xóa bài |
| Phản đối | Người đăng gửi chứng cứ để giữ tài liệu | Kháng cáo |

## Không làm

- Chữ in hoa giãn cách.
- Dòng chữ nhỏ trang trí phía trên tiêu đề.
- Chuỗi thông tin nối bằng dấu chấm giữa.
- Thẻ lồng thẻ.
- Số liệu, lời khen hay logo đối tác bịa.
- Emoji.

## Icon

- Icon nét nằm trong `src/themes/vnudocs/icons.tsx`: khung 24, nét tròn, có một phần nhạt làm lớp sau. Tự vẽ, không chép từ bộ nào. Thêm icon mới thì vẽ ở file này, không cài thêm bộ icon.
