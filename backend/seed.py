from backend.config import db_path


def main() -> None:
    path = db_path()
    print(f"Sample data comes in Phase 3. Database: {path}")


if __name__ == "__main__":
    main()
