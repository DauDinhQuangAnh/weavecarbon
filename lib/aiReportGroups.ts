/**
 * Nhóm nghiệp vụ của 15 báo cáo AI, hiển thị thay cho "Đợt triển khai" trên
 * thẻ báo cáo ở /report-builder. Bản tiếng Anh nằm trong lib/i18n/en/dictionary.ts.
 */
export const AI_REPORT_GROUP_BY_CODE: Record<string, string> = {
  "BC-01": "Định kỳ",
  "BC-07": "Định kỳ",
  "BC-02": "Kiểm kê KNK",
  "BC-03": "Kiểm kê KNK",
  "BC-06": "Kiểm kê KNK",
  "BC-04": "Sản phẩm & lô hàng",
  "BC-05": "Sản phẩm & lô hàng",
  "BC-13": "Sản phẩm & lô hàng",
  "BC-08": "Thị trường & CBAM",
  "BC-14": "Thị trường & CBAM",
  "BC-11": "Chuỗi cung ứng",
  "BC-12": "Chuỗi cung ứng",
  "BC-09": "Đo lường & dữ liệu",
  "BC-10": "Đo lường & dữ liệu",
  "BC-15": "Đo lường & dữ liệu",
};

export const aiReportGroupLabel = (code: string) => AI_REPORT_GROUP_BY_CODE[code] ?? "Báo cáo khác";
