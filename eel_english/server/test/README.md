# Backend tests

Các test Go được gom tại `server/test/api` và chạy với package ngoài
`api_test`. `server/internal/api/test_exports.go` chỉ cung cấp các adapter
`ForTest` tối thiểu cho rule nội bộ cần được kiểm thử; API HTTP production
không thay đổi.

Chạy toàn bộ test:

```powershell
cd server
go test ./...
```
