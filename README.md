# Nhật Ký Thanh Niên Làm Theo Lời Bác

**Cổng thông tin và nền tảng số hóa ký ức lịch sử**

Đơn vị phối hợp triển khai: 37 Tổ Dân Phố Phường Xuân Hương (TP. Đà Lạt) và các cơ sở Đoàn thanh niên.

---

## Tổng quan

Nhật Ký Thanh Niên Làm Theo Lời Bác là ứng dụng web tiến bộ (PWA) phục vụ việc lưu giữ, chia sẻ và lan tỏa các câu chuyện, tư liệu lịch sử gắn với phong trào thanh niên. Nền tảng lấy cảm hứng từ tinh thần của phong trào "Thời Hoa Lửa", cho phép đoàn viên, thanh niên và người dân đăng bài, xem tư liệu, tìm kiếm và tham gia thi đua trên cùng một hệ thống.

Hệ thống được xây dựng theo hướng xuất bản tĩnh, vận hành trên hạ tầng miễn phí, dễ triển khai và có chi phí duy trì thấp.

## Giá trị cung cấp

- **Số hóa ký ức lịch sử:** tập hợp tư liệu, hình ảnh và câu chuyện vào một cổng thông tin thống nhất.
- **Khuyến khích tham gia:** cho phép cộng đồng đăng bài, chia sẻ và thi đua ngay trên nền tảng.
- **Đảm bảo chất lượng nội dung:** mọi bài viết đều qua kiểm duyệt trước khi xuất bản.
- **Truy cập mọi lúc, mọi nơi:** hoạt động trên máy tính và điện thoại, có thể cài đặt như ứng dụng và dùng lại khi mất mạng.

## Tính năng chính

| Nhóm | Mô tả |
|---|---|
| Trang chủ | Banner giới thiệu, trục thời gian tương tác với 7 mốc lịch sử (1931, 1954, 1968, 1972, 1975, 1988 và hiện nay), kèm tư liệu hình ảnh và trích dẫn. |
| Tìm kiếm | Tìm kiếm tức thì, hỗ trợ gõ có dấu hoặc không dấu. |
| Bản đồ ký ức | Bản đồ Việt Nam dạng SVG tương tác, thể hiện các địa danh lịch sử, bao gồm quần đảo Hoàng Sa, Trường Sa và cụm Nhà giàn DK1. |
| Bảng xếp hạng thi đua | Vinh danh Top 3 và các danh mục thi đua theo đơn vị, trong đó có 37 Tổ Dân Phố Phường Xuân Hương. |
| Đăng bài | Trình soạn thảo hỗ trợ chọn ảnh, kéo thả, dán ảnh từ bộ nhớ tạm, tự động nén ảnh, chọn nhanh đơn vị và xem trước bài viết trước khi gửi. |
| Hiển thị bài viết | Bố cục album ảnh nhiều tấm theo kiểu mạng xã hội, trang chi tiết bài viết. |
| Trải nghiệm đọc | Điều chỉnh cỡ chữ, lưu tiến độ đọc, lưu và chia sẻ bài; lượt xem và lượt tim đồng bộ qua Supabase sau khi chạy migration. |
| Điều hướng di động | Thanh điều hướng nhanh cố định phía dưới, menu dễ chạm và vùng an toàn phù hợp cho iPhone, Android. |
| Kiểm duyệt | Hàng đợi kiểm duyệt cho Ban Biên tập: duyệt bài, từ chối kèm lý do hoặc gỡ bài đã đăng. |

## Kiến trúc kỹ thuật

| Thành phần | Công nghệ |
|---|---|
| Khung ứng dụng | Astro 5 (xuất bản tĩnh) |
| Giao diện | React, Tailwind CSS |
| Hiệu ứng | GSAP |
| Ứng dụng web tiến bộ | Web App Manifest, Service Worker |
| Lưu trữ dữ liệu | Lưu cục bộ trên trình duyệt; có thể kết nối Supabase để dùng chung dữ liệu |
| Lưu trữ ảnh | Cloudinary (tùy chọn) |
| Triển khai | GitHub Pages với GitHub Actions |

## Cấu trúc thư mục

```
├── .github/workflows/   Quy trình build và xuất bản tự động
├── public/              Ảnh tư liệu, manifest PWA, service worker
└── src/
    ├── components/      Thành phần giao diện (admin, common, home, map, search, story)
    ├── layouts/         Bố cục dùng chung
    ├── lib/             Quản lý dữ liệu và phiên làm việc
    └── pages/           Các trang của ứng dụng
```
