# Chạy nhanh EEL + ECU

## Một click trên Windows

Double-click một trong các file ở thư mục gốc dự án:

- `START_ALL.cmd`: chạy cả EEL và ECU;
- `START_EEL.cmd`: chỉ chạy EEL English;
- `START_ECU.cmd`: chỉ chạy ECU — English Club of UTT.

Launcher sẽ tự:

- kiểm tra Node.js, npm và Go;
- tự chạy `npm install` nếu frontend chưa có `node_modules`;
- mở API và frontend của EEL, ECU ở các terminal riêng;
- không mở trùng process nếu port đã chạy;
- mở hai website sau khi frontend sẵn sàng.

## Chạy từ terminal

```powershell
cd D:\WorkSpace\envCode\LearningEnglish
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-all.ps1
```

Không mở trình duyệt khi test:

```powershell
.\START_ALL.cmd -NoBrowser
```

Chạy từng dự án mà không mở trình duyệt:

```powershell
.\START_EEL.cmd -NoBrowser
.\START_ECU.cmd -NoBrowser
```

## Cổng mặc định

| Dịch vụ | EEL | ECU |
| --- | ---: | ---: |
| Frontend | `3000` | `3100` |
| API | `8080` | `8081` |

Nếu API báo chưa sẵn sàng, kiểm tra PostgreSQL và terminal API tương ứng. Frontend vẫn có thể mở, nhưng các chức năng lưu tiến độ/đăng nhập cần API và database hoạt động.
