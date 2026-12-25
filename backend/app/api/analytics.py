from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from .. import schemas, crud, models
from ..database import get_db
from .auth import get_current_user
import pandas as pd
from sklearn.cluster import KMeans

router = APIRouter()

@router.get("/clusters", response_model=Dict[str, Any])
def get_spending_clusters(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    transactions = crud.get_transactions(db, user_id=current_user.id, skip=0, limit=1000)
    
    # Filter for expenses only
    expenses = [t for t in transactions if t.type == "expense"]
    if len(expenses) < 3:
        return {"message": "Not enough data for clustering", "clusters": []}
    
    # Prepare data for clustering (amount and frequency-related features)
    df = pd.DataFrame([{"id": t.id, "amount": t.amount, "category_id": t.category_id} for t in expenses])
    
    # Perform K-Means clustering
    n_clusters = min(3, len(df))
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init='auto')
    df['cluster'] = kmeans.fit_predict(df[['amount', 'category_id']])
    
    # Update DB with cluster assignments (optional, but good for tracking)
    for idx, row in df.iterrows():
        t = db.query(models.Transaction).filter(models.Transaction.id == row['id']).first()
        if t:
            t.cluster = row['cluster']
    db.commit()
    
    # Aggregate results for frontend
    cluster_summary = df.groupby('cluster').agg({'amount': ['mean', 'count'], 'category_id': lambda x: x.mode()[0] if len(x.mode()) > 0 else None}).reset_index()
    
    clusters_data = []
    for _, row in cluster_summary.iterrows():
        clusters_data.append({
            "cluster": int(row[('cluster', '')]),
            "avg_amount": float(row[('amount', 'mean')]),
            "count": int(row[('amount', 'count')]),
            "main_category_id": int(row[('category_id', '<lambda>')]) if pd.notna(row[('category_id', '<lambda>')]) else None,
            "description": "Cluster description placeholder"
        })
        
    return {"clusters": clusters_data}
