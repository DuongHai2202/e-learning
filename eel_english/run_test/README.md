# Runtime & test workspace

Thư mục này chỉ chứa artefact sinh ra khi chạy, kiểm thử hoặc debug local:

- `cache/`: Go build/test cache và các cache tạm.
- `logs/`: log backend/frontend đã redirect khi chạy local.
- `bin/`: binary build thử trên Windows.
- `scripts/`: script kiểm thử, seed/fix dữ liệu và smoke check.
- `config/.env.example`: template biến môi trường local; copy sang `server/.env` khi cần.

Các thư mục con đã được ignore trong Git. Không đặt source code production,
secret hoặc dữ liệu người học thật vào đây.
