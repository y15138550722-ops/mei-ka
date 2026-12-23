export const MAX_CONTRACT_SIZE = 20 * 1024 * 1024;
export function contractUploadDate(uploadedAt) {
  if (!uploadedAt || !Number.isFinite(Date.parse(uploadedAt))) return '未记录';
  return new Intl.DateTimeFormat('zh-CN', {timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(uploadedAt));
}
export function clientContracts(client) {
  return Array.isArray(client?.contracts) ? client.contracts : client?.contract ? [client.contract] : [];
}
export function contractsError(files) {
  if (!Array.isArray(files) || !files.length) return '请至少上传一个合同文件';
  for (const file of files) {
    const error = contractError(file);
    if (error) return `${file?.name || '合同文件'}：${error}`;
  }
  return '';
}
export function contractError(file) {
  if (!file) return '请上传合同';
  if (!/\.(pdf|doc|docx)$/i.test(file.name || '')) return '合同仅支持 PDF、Word（.doc、.docx）文件';
  if (!Number.isInteger(file.size) || file.size <= 0) return '合同文件不能为空';
  if (file.size > MAX_CONTRACT_SIZE) return '合同文件大小不能超过20MB';
  const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream', 'application/zip', ''];
  if (!allowedTypes.includes(file.type || '')) return '合同仅支持 PDF、Word（.doc、.docx）文件';
  return '';
}
