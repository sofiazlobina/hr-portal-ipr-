from fastapi import HTTPException


def filter_id_range(query, column, min_id: int | None, max_id: int | None):
    if min_id is not None and max_id is not None and min_id > max_id:
        raise HTTPException(status_code=400, detail="Минимальный ID не может быть больше максимального")
    if min_id is not None:
        query = query.filter(column >= min_id)
    if max_id is not None:
        query = query.filter(column <= max_id)
    return query
