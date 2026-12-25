import pandas as pd
df = pd.DataFrame({'cluster': [0, 0, 1], 'amount': [10, 20, 30], 'category_id': [1, 1, 2]})
cluster_summary = df.groupby('cluster').agg({
    'amount': ['mean', 'count'], 
    'category_id': lambda x: x.mode()[0] if len(x.mode()) > 0 else None
}).reset_index()

clusters_data = []
for _, row in cluster_summary.iterrows():
    print(row['cluster'])
    clusters_data.append({
        "cluster": int(row[('cluster', '')]),
        "avg_amount": float(row[('amount', 'mean')]),
        "count": int(row[('amount', 'count')]),
        "main_category_id": int(row[('category_id', '<lambda>')]) if pd.notna(row[('category_id', '<lambda>')]) else None,
    })
print(clusters_data)
