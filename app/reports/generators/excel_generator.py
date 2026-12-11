"""Генератор Excel файлов."""
import xlsxwriter
from io import BytesIO
from typing import List, Dict


class ExcelGenerator:
    @staticmethod
    def generate(data: List[Dict], headers: List[str], sheet_name: str = 'Отчет') -> BytesIO:
        """Генерирует Excel файл с форматированием."""
        output = BytesIO()
        workbook = xlsxwriter.Workbook(output)
        worksheet = workbook.add_worksheet(sheet_name)

        # Форматирование заголовков
        header_format = workbook.add_format({
            'bold': True,
            'bg_color': '#D9E1F2',
            'border': 1,
            'align': 'center',
            'font_size': 11
        })

        # Форматирование чисел
        money_format = workbook.add_format({'num_format': '#,##0.00'})
        int_format = workbook.add_format({'num_format': '#,##0'})
        percent_format = workbook.add_format({'num_format': '0.00%'})

        # Запись заголовков
        for col, header in enumerate(headers):
            worksheet.write(0, col, header, header_format)

        # Запись данных
        for row_idx, row_data in enumerate(data, start=1):
            for col_idx, header in enumerate(headers):
                value = row_data.get(header, '')
                # Применение форматирования
                if 'amount' in header or 'price' in header or 'revenue' in header:
                    worksheet.write(row_idx, col_idx, value, money_format)
                elif 'count' in header or 'quantity' in header or 'plans' in header or 'employees' in header:
                    worksheet.write(row_idx, col_idx, value, int_format)
                elif 'progress' in header or 'percentage' in header:
                    worksheet.write(row_idx, col_idx, value / 100 if isinstance(value, (int, float)) else value, percent_format)
                else:
                    worksheet.write(row_idx, col_idx, value)

        # Автоширина колонок
        for col_idx, header in enumerate(headers):
            max_length = max(
                len(str(header)),
                max((len(str(row.get(header, ''))) for row in data), default=0)
            )
            worksheet.set_column(col_idx, col_idx, max_length + 2)

        workbook.close()
        output.seek(0)
        return output