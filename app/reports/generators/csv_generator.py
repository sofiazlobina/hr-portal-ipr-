"""Генератор CSV файлов."""
import csv
from io import StringIO, BytesIO
from typing import List, Dict


class CSVGenerator:
    @staticmethod
    def generate(data: List[Dict], headers: List[str]) -> BytesIO:
        """Генерирует CSV с BOM для корректного отображения кириллицы в Excel."""
        output = StringIO()
        # BOM для UTF-8 — критично для Excel
        output.write('\ufeff')
        writer = csv.DictWriter(output, fieldnames=headers)
        writer.writeheader()
        for row in data:
            writer.writerow(row)
        # Конвертируем в BytesIO с явной кодировкой UTF-8
        return BytesIO(output.getvalue().encode('utf-8'))