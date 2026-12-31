-- Mỗi bài nhạc hoặc lời là một mục; bản có updated_at lớn hơn thắng.
CREATE TABLE items (
  kind TEXT NOT NULL CHECK (kind IN ('track', 'lyrics')),
  id TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  -- JSON; NULL nghĩa là đã xóa, giữ lại dòng để các máy khác biết mà xóa theo.
  data TEXT,
  PRIMARY KEY (kind, id)
) WITHOUT ROWID;

-- File nhạc cắt nhỏ, mã hóa base64: D1 giới hạn 2 MB mỗi dòng.
CREATE TABLE chunks (
  track_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  position INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (track_id, version, position)
);
