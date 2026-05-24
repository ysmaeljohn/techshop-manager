from sqlmodel import Field, SQLModel, create_engine

class Laptop(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    brand: str = Field(min_length=1)
    model: str = Field(min_length=1)
    price: int
    is_active: bool = True

sqlite_url = "sqlite:///techshop.db"
engine = create_engine(sqlite_url)

# Creates a database
def create_db_and_table():
    SQLModel.metadata.create_all(engine)