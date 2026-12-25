import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app import models
from app.core.security import get_password_hash

models.Base.metadata.create_all(bind=engine)

def seed_db():
    db = SessionLocal()
    
    if db.query(models.User).filter(models.User.email == "demo@example.com").first():
        print("Cleaning up old demo data to regenerate realistic data...")
        user = db.query(models.User).filter(models.User.email == "demo@example.com").first()
        db.query(models.Transaction).filter(models.Transaction.owner_id == user.id).delete()
        db.query(models.Category).filter(models.Category.owner_id == user.id).delete()
        db.query(models.User).filter(models.User.email == "demo@example.com").delete()
        db.commit()
        
    print("Seeding database with realistic demo data...")
    
    demo_user = models.User(
        email="demo@example.com",
        hashed_password=get_password_hash("password123")
    )
    db.add(demo_user)
    db.commit()
    db.refresh(demo_user)
    
    categories_data = [
        {"name": "Salary", "type": "income"},
        {"name": "Freelance", "type": "income"},
        {"name": "Food", "type": "expense"},
        {"name": "Transport", "type": "expense"},
        {"name": "Rent", "type": "expense"},
        {"name": "Shopping", "type": "expense"},
        {"name": "Entertainment", "type": "expense"},
        {"name": "Subscriptions", "type": "expense"},
        {"name": "Health", "type": "expense"},
        {"name": "Travel", "type": "expense"}
    ]
    
    cats = {}
    for c in categories_data:
        cat = models.Category(name=c["name"], type=c["type"], owner_id=demo_user.id)
        db.add(cat)
        db.commit()
        db.refresh(cat)
        cats[c["name"]] = cat.id

    transactions = []
    now = datetime.now()
    
    # 1. Income
    for i in range(6):
        date = now - timedelta(days=30 * i + 5)
        transactions.append(models.Transaction(
            amount=4000.00, type="income", date=date, 
            notes="Tech Corp Salary", category_id=cats["Salary"], owner_id=demo_user.id
        ))
    for i in range(2):
        date = now - timedelta(days=random.randint(20, 150))
        transactions.append(models.Transaction(
            amount=round(random.uniform(300.0, 600.0), 2), type="income", date=date, 
            notes="Freelance Client", category_id=cats["Freelance"], owner_id=demo_user.id
        ))

    # 2. Large Expenses (Rent, Travel, Health) $200-$1500
    for i in range(6):
        date = now - timedelta(days=30 * i + 2)
        transactions.append(models.Transaction(
            amount=1400.00, type="expense", date=date, 
            notes="Apartment Rent", category_id=cats["Rent"], owner_id=demo_user.id
        ))
    
    for _ in range(3):
        date = now - timedelta(days=random.randint(10, 180))
        transactions.append(models.Transaction(
            amount=round(random.uniform(400.0, 1500.0), 2), type="expense", date=date, 
            notes=random.choice(["Flight Tickets", "Hotel Booking", "Airbnb Vacation"]), 
            category_id=cats["Travel"], owner_id=demo_user.id
        ))
        
    for _ in range(4):
        date = now - timedelta(days=random.randint(10, 180))
        transactions.append(models.Transaction(
            amount=round(random.uniform(200.0, 500.0), 2), type="expense", date=date, 
            notes=random.choice(["Dental Checkup", "Pharmacy", "Specialist Doctor"]), 
            category_id=cats["Health"], owner_id=demo_user.id
        ))

    # 3. Small to Medium Purchases (Food, Transport, Shopping, Entertainment) $5-$50 / $50-$150
    for _ in range(35):
        date = now - timedelta(days=random.randint(1, 180))
        transactions.append(models.Transaction(
            amount=round(random.uniform(5.00, 45.00), 2), type="expense", date=date, 
            notes=random.choice(["Sweetgreen", "Local Cafe", "Trader Joe's", "Doordash"]), 
            category_id=cats["Food"], owner_id=demo_user.id
        ))
        
    for _ in range(20):
        date = now - timedelta(days=random.randint(1, 180))
        transactions.append(models.Transaction(
            amount=round(random.uniform(10.0, 45.0), 2), type="expense", date=date, 
            notes=random.choice(["Uber Ride", "Gas Station", "Train Ticket"]), 
            category_id=cats["Transport"], owner_id=demo_user.id
        ))

    for _ in range(15):
        date = now - timedelta(days=random.randint(1, 180))
        transactions.append(models.Transaction(
            amount=round(random.uniform(30.0, 150.0), 2), type="expense", date=date, 
            notes=random.choice(["Amazon", "Nike Store", "Target"]), 
            category_id=cats["Shopping"], owner_id=demo_user.id
        ))
        
    for _ in range(12):
        date = now - timedelta(days=random.randint(1, 180))
        transactions.append(models.Transaction(
            amount=round(random.uniform(25.0, 80.0), 2), type="expense", date=date, 
            notes=random.choice(["Movie Theater", "Concert Tickets", "Museum Entry"]), 
            category_id=cats["Entertainment"], owner_id=demo_user.id
        ))
        
    # 4. Subscriptions
    subs = [("Netflix", 15.99), ("Spotify", 10.99), ("Gym", 45.00)]
    for sub_name, amt in subs:
        for i in range(6):
            date = now - timedelta(days=30 * i + random.randint(10, 20))
            transactions.append(models.Transaction(
                amount=amt, type="expense", date=date, 
                notes=sub_name, category_id=cats["Subscriptions"], owner_id=demo_user.id
            ))

    db.add_all(transactions)
    db.commit()
    
    # Run ML clustering
    import pandas as pd
    from sklearn.cluster import KMeans
    
    expenses = [t for t in db.query(models.Transaction).filter(
        models.Transaction.owner_id == demo_user.id,
        models.Transaction.type == "expense"
    ).all()]
    
    if len(expenses) >= 3:
        df = pd.DataFrame([{"id": t.id, "amount": t.amount, "category_id": t.category_id} for t in expenses])
        kmeans = KMeans(n_clusters=3, random_state=42, n_init='auto')
        df['cluster'] = kmeans.fit_predict(df[['amount', 'category_id']])
        
        for idx, row in df.iterrows():
            t = db.query(models.Transaction).filter(models.Transaction.id == row['id']).first()
            if t:
                t.cluster = int(row['cluster'])
        db.commit()

    print(f"Generated {len(transactions)} realistic transactions!")
    db.close()

if __name__ == "__main__":
    seed_db()
