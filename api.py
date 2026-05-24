from fastapi import FastAPI, HTTPException
from sqlmodel import Session, select, col, func
from database import engine, Laptop, create_db_and_table
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"], 
)

@app.on_event("startup")
def on_startup():
    create_db_and_table()

# ROOT
@app.get("/")
def root():
    return {"message": "Welcome to TechShop API!"}

# CREATE
@app.post("/laptops/add")
def add_laptop(laptop: Laptop):
    with Session(engine) as session:
        if laptop.price <= 0:
            raise HTTPException(
                status_code=400, 
                detail="Price must be a positive number greater than 0!"
            )

        statement = select(Laptop).where(
            Laptop.brand == laptop.brand, 
            Laptop.model == laptop.model
        )

        existing_laptop = session.exec(statement).first()

        if existing_laptop:
            raise HTTPException(
                status_code=400,
                detail=f"The laptop '{laptop.brand} {laptop.model}' is already in the inventory!"
            )

        session.add(laptop)
        session.commit()
        session.refresh(laptop)
        return laptop

# READ
@app.get("/laptops")
def get_laptops():
    with Session(engine) as session:
        statement = select(Laptop).where(Laptop.is_active == True)
        laptops = session.exec(statement).all()
        return laptops
    
# SEARCH
@app.get("/laptops/search")
def search_laptops(query):
    with Session(engine) as session:
        statement = select(Laptop).where(
            (col(Laptop.brand).contains(query) | col(Laptop.model).contains(query)) & Laptop.is_active == True
        )

        results = session.exec(statement).all()

        return results

# UPDATE
@app.patch("/laptops/{laptop_id}")
def update_laptop(laptop_id: int, update_data: Laptop):
    with Session(engine) as session:
        db_laptop = session.get(Laptop, laptop_id)

    if not db_laptop:
        raise HTTPException(status_code=404, detail="Laptop not found")
    
    new_data = update_data.model_dump(exclude_unset=True)

    for key, value in new_data.items():
        setattr(db_laptop, key, value)

    session.add(db_laptop)
    session.commit()
    session.refresh(db_laptop)
    return db_laptop

# DELETE
@app.delete("/laptops/delete/{laptop_id}")
def delete_item(laptop_id: int):
    with Session(engine) as session:
        laptop = session.get(Laptop, laptop_id)
        
        if not laptop:
            raise HTTPException(status_code=404, detail="Laptop not found")
        
        laptop.is_active = False
        session.add(laptop)
        session.commit()

        return {"message": "Laptop successfully moved to trash bin"}

# TRASHBIN
@app.get("/laptops/trash")
def trashbin():
    with Session(engine) as session:
        statement = select(Laptop).where(Laptop.is_active == False)
        laptops = session.exec(statement).all()
        return laptops
    
# PERMANENT DELETE
@app.delete("/laptops/permanent-delete/{laptop_id}")
def delete_item(laptop_id: int):
    with Session(engine) as session:
        laptop = session.get(Laptop, laptop_id)
        
        if not laptop:
            raise HTTPException(status_code=404, detail="Laptop not found")
        
        session.delete(laptop)
        session.commit()

        return {"message": "Laptop successfully deleted"}
    
# DASHBOARD
@app.get("/laptops/dashboard")
def dashboard():
    with Session(engine) as session:
        count_statement = select(func.count(Laptop.id)).where(Laptop.is_active == True)
        active_count = session.exec(count_statement).one() or 0 # or 0 for converting None value into 0 value

        valuation_statement = select(func.sum(Laptop.price)).where(Laptop.is_active == True)
        total_valuation = session.exec(valuation_statement).one() or 0

        trash_statement = select(func.count(Laptop.id)).where(Laptop.is_active == False)
        trash_count = session.exec(trash_statement).one() or 0

        return {
            "total_products": active_count,
            "total_price": total_valuation,
            "items_in_trash": trash_count
        }