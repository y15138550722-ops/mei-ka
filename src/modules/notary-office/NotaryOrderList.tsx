import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getExternalNotaryOrders, type ExternalNotaryOrder } from '../../services/externalNotaryOrderService';
import { useTranslation } from '../../shared/i18n/config';
import {
  getNotaryOfficeOrders,
  syncNotaryOfficeCompletionToManagement,
  syncNotaryOfficeRejectionToExternalOrder,
  syncNotaryOfficeRejectionToManagement,
  updateNotaryOfficeOrder,
} from '../../services/notaryOfficeOrderService';
import ListUnifiedPagination from '../../shared/components/list/ListUnifiedPagination';
import type { Order, OrderStatus, ProcessType } from '../../shared/types';
import { formatBeijingTimestamp } from '../../shared/utils/dateTime';
import { resolveLocalImageSource } from '../../shared/utils/localImageStore';
import { getLanguageOptionsForProduct } from '../../shared/utils/notaryLanguageOptions';
import { getProcessTypeTone } from '../../shared/utils/productProcessType';
import './NotaryOrderList.css';

const NOTARY_SOURCE_STATUSES: OrderStatus[] = [
  'pending_review',
  'in_production',
  'shipped',
  'completed',
  'rejected',
];

const NOTARY_VISIBLE_STATUSES: OrderStatus[] = [
  'pending_review',
  'in_production',
  'completed',
  'rejected',
];

const NOTARY_STATUS_LABELS: Array<{ label: string; value: OrderStatus | '' }> = [
  { label: '全部', value: '' },
  { label: '待审核', value: 'pending_review' },
  { label: '认证中', value: 'in_production' },
  { label: '已办结', value: 'completed' },
  { label: '已驳回', value: 'rejected' },
];

const NOTARY_PRODUCT_OPTIONS = ['公证单号', '公证双号', '公证海牙单号', '公证海牙双号'];

const NOTARY_DOWNLOAD_TEMPLATE_FILE_NAME = '姓名+国家+语言+产品名称.zip';
const NOTARY_DOWNLOAD_TEMPLATE_ROOT_NAME = '姓名+国家+语言+产品名称';
const NOTARY_DOWNLOAD_TEMPLATE_NAME_PLACEHOLDER = '姓名';
const NOTARY_DOWNLOAD_TEMPLATE_URL = encodeURI(`/ETC/Notary Office Template/${NOTARY_DOWNLOAD_TEMPLATE_FILE_NAME}`);
const NOTARY_DOWNLOAD_TEMPLATE_PATHS = [
  {
    fileName: NOTARY_DOWNLOAD_TEMPLATE_FILE_NAME,
    path: NOTARY_DOWNLOAD_TEMPLATE_URL,
  },
];
const EXTERNAL_NOTARY_SOURCE_EMAIL_PREFIX = 'external-notary-order-';
const EXTERNAL_NOTARY_SOURCE_EMAIL_DOMAIN = 'meika.local';

const NOTARY_LANGUAGE_COUNTRY_MAP: Record<string, string> = {
  英语: '美国',
  法语: '法国',
  德语: '德国',
  日语: '日本',
};

const getNotaryUseCountry = (order: Order) =>
  order.useCountry?.trim() || order.domesticLicenseInfo?.foreignCountry?.trim() || '';

const getNotaryDocumentType = (order: Order) =>
  order.productName?.includes('双号') ? '双号' : '单号';

const NOTARY_PRIORITY_OPTIONS: Array<{ value: ProcessType; label: string }> = [
  { value: 'urgent', label: '紧急办理' },
  { value: 'priority', label: '优先办理' },
  { value: 'normal', label: '正常办理' },
];

const NOTARY_PRIORITY_LABELS: Record<ProcessType, string> = {
  urgent: '紧急办理',
  priority: '优先办理',
  normal: '正常办理',
};

const getCurrentTimestamp = () => formatBeijingTimestamp();

const getNotaryVisibleStatus = (status: OrderStatus): OrderStatus => {
  if (status === 'translating' || status === 'pending_production') return 'in_production';
  if (status === 'shipped') return 'completed';
  return status;
};

const getInitialNotaryFilterStatus = (status: string | null): OrderStatus | '' => {
  if (!status) return '';
  if (status === 'translating' || status === 'pending_production') return 'in_production';
  if (status === 'shipped') return 'completed';
  return NOTARY_VISIBLE_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : '';
};

const sanitizeDownloadPart = (value: string) => value.replace(/[\\/:*?"<>|]/g, '-').trim();

const isExternalNotarySourceOrder = (order: Pick<Order, 'customerEmail' | 'logs'>) =>
  (order.customerEmail.startsWith(EXTERNAL_NOTARY_SOURCE_EMAIL_PREFIX) &&
    order.customerEmail.endsWith(`@${EXTERNAL_NOTARY_SOURCE_EMAIL_DOMAIN}`)) ||
  order.logs.some((log) => /来源[:：]\s*([A-Za-z]\d+)/.test(log.action));

const getExternalNotarySourceOrderId = (order: Pick<Order, 'customerEmail' | 'logs'>) => {
  const sourceEmail = order.customerEmail?.trim().toLowerCase() || '';
  const emailPrefix = `${EXTERNAL_NOTARY_SOURCE_EMAIL_PREFIX}`;

  if (sourceEmail.startsWith(emailPrefix) && sourceEmail.endsWith(`@${EXTERNAL_NOTARY_SOURCE_EMAIL_DOMAIN}`)) {
    return sourceEmail.slice(emailPrefix.length, sourceEmail.indexOf('@')).toUpperCase();
  }

  const sourceLog = [...order.logs].reverse().find((log) => log.action.match(/来源[:：]\s*([A-Za-z]\d+)/));
  const matchedOrderId = sourceLog?.action.match(/来源[:：]\s*([A-Za-z]\d+)/)?.[1]?.trim();
  return matchedOrderId ? matchedOrderId.toUpperCase() : undefined;
};

const getNotaryCountryLabel = (order: Order) => {
  const useCountry = getNotaryUseCountry(order);
  if (useCountry) {
    return useCountry;
  }

  if (order.language && NOTARY_LANGUAGE_COUNTRY_MAP[order.language]) {
    return NOTARY_LANGUAGE_COUNTRY_MAP[order.language];
  }

  return '国家未设置';
};

const getNotaryProductionFileContext = (order: Order) => {
  const name = sanitizeDownloadPart(order.licenseName || order.customerName || '姓名未设置');
  const country = sanitizeDownloadPart(getNotaryCountryLabel(order));
  const language = sanitizeDownloadPart(order.language || '语言未设置');
  const documentType = sanitizeDownloadPart(getNotaryDocumentType(order));
  const rootName = [name, country, language, documentType].join('_');

  return {
    name,
    country,
    language,
    documentType,
    rootName,
    zipFileName: `${rootName}.zip`,
  };
};

const buildNotaryZipFilename = (order: Order) => getNotaryProductionFileContext(order).zipFileName;

const buildExternalNotaryZipFilename = (externalOrder: ExternalNotaryOrder) => {
  const name = sanitizeDownloadPart(externalOrder.licenseName || externalOrder.customerName || '姓名未设置');
  const pinyin = sanitizeDownloadPart(
    [externalOrder.surnamePinyin?.trim(), externalOrder.givenNamePinyin?.trim()].filter(Boolean).join(' ') || '姓名拼音未设置',
  );
  const useCountry = sanitizeDownloadPart(externalOrder.useCountry?.trim() || '使用国家未设置');
  const language = sanitizeDownloadPart(externalOrder.language?.trim() || '语言未设置');
  const productName = sanitizeDownloadPart(externalOrder.productName?.trim() || '产品名称未设置');
  const serviceName = sanitizeDownloadPart(externalOrder.serviceName?.trim() || '服务类型未设置');

  return `${[name, pinyin, useCountry, language, productName, serviceName].join(' ')}.zip`;
};

const renameNotaryTemplatePath = (path: string, context: ReturnType<typeof getNotaryProductionFileContext>) => {
  const normalizedPath = path.replace(/\\/g, '/');
  const pathSegments = normalizedPath.split('/');

  return pathSegments
    .map((segment) =>
      segment
        .split(NOTARY_DOWNLOAD_TEMPLATE_ROOT_NAME)
        .join(context.rootName)
        .split(NOTARY_DOWNLOAD_TEMPLATE_NAME_PLACEHOLDER)
        .join(context.name),
    )
    .join('/');
};

const getAttachmentExtension = (fileName: string, source: string) => {
  const normalizedFileName = fileName.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(png)$/.test(normalizedFileName)) return 'png';
  if (/\.(jpg|jpeg)$/.test(normalizedFileName)) return 'jpg';
  if (/\.(gif)$/.test(normalizedFileName)) return 'gif';
  if (/\.(webp)$/.test(normalizedFileName)) return 'webp';

  const normalizedSource = source.split('?')[0].split('#')[0].toLowerCase();
  if (normalizedSource.endsWith('.png')) return 'png';
  if (normalizedSource.endsWith('.jpg') || normalizedSource.endsWith('.jpeg')) return 'jpg';
  if (normalizedSource.endsWith('.gif')) return 'gif';
  if (normalizedSource.endsWith('.webp')) return 'webp';

  const mimeMatch = source.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,/);
  if (mimeMatch?.[1]) {
    return mimeMatch[1] === 'jpeg' ? 'jpg' : mimeMatch[1];
  }

  return 'png';
};

const buildExternalAttachmentFileName = (attachment: ExternalNotaryOrder['attachments'][number], resolvedSource: string) => {
  const rawName = sanitizeDownloadPart(attachment.name?.trim() || attachment.title?.trim() || attachment.key);
  if (/\.[A-Za-z0-9]+$/.test(rawName)) {
    return rawName;
  }
  return `${rawName}.${getAttachmentExtension(rawName, resolvedSource)}`;
};

const getProductionDisplayNotaryOfficeName = (order: Order) =>
  order.productionDisplayNotaryOfficeName?.trim() ||
  order.auditSelectedNotaryOfficeName?.trim() ||
  order.pushedNotaryOfficeName?.trim() ||
  '未选择';

const getNotaryOrderPriority = (order: Order): ProcessType => getProcessTypeTone(order.processType);

const getNotaryOrderPriorityLabel = (order: Order) => NOTARY_PRIORITY_LABELS[getNotaryOrderPriority(order)];

const getNotaryOrderPushTimeValue = (order: Order) => {
  const submissionLog = order.logs.find((log) => /送审至|公证处已接收|推送至/.test(log.action) && log.time?.trim());

  return submissionLog?.time?.trim() || order.createdAt?.trim() || order.updatedAt?.trim() || '';
};

const getNotaryOrderDestination = (order: Order) =>
  order.useCountry?.trim() ||
  order.domesticLicenseInfo?.foreignCountry?.trim() ||
  (order.language ? NOTARY_LANGUAGE_COUNTRY_MAP[order.language] : '') ||
  '';

const getNotaryOrderPushDate = (order: Order) => getNotaryOrderPushTimeValue(order).slice(0, 10);

const getNotaryStatusTagClass = (status: OrderStatus) => {
  const map: Record<OrderStatus, string> = {
    translating: 'warning',
    pending_review: 'pending',
    pending_production: 'processing',
    in_production: 'warning',
    shipped: 'shipped',
    completed: 'completed',
    cancelled: 'cancelled',
    rejected: 'rejected',
  };

  return `tag tag--${map[status] || 'pending'}`;
};

const getRejectReason = (order: Order) => {
  const directReason = order.rejectReason?.trim();
  if (directReason) {
    return directReason;
  }

  if (order.status === 'rejected' && order.remark?.trim()) {
    return order.remark.trim();
  }

  const rejectLog = [...order.logs].reverse().find((log) => /驳回|拒绝/.test(log.action));
  if (!rejectLog) {
    return '-';
  }

  const parts = rejectLog.action.split(/[:：]/);
  return parts.length > 1 ? parts.slice(1).join('：').trim() || rejectLog.action : rejectLog.action;
};

const NotaryOrderList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentQueryStatus = useMemo(() => getInitialNotaryFilterStatus(searchParams.get('status')), [searchParams]);

  const [allOrders, setAllOrders] = useState<Order[]>(() => getNotaryOfficeOrders());
  const [filterStatus, setFilterStatus] = useState<OrderStatus | ''>(currentQueryStatus);
  const [filterProduct, setFilterProduct] = useState('');
  const [filterLanguage, setFilterLanguage] = useState('');
  const [filterDestination, setFilterDestination] = useState('');
  const [filterPushDateFrom, setFilterPushDateFrom] = useState('');
  const [filterPushDateTo, setFilterPushDateTo] = useState('');
  const [filterPriority, setFilterPriority] = useState<ProcessType | ''>('');
  const [filterName, setFilterName] = useState('');
  const [appliedFilterProduct, setAppliedFilterProduct] = useState('');
  const [appliedFilterLanguage, setAppliedFilterLanguage] = useState('');
  const [appliedFilterDestination, setAppliedFilterDestination] = useState('');
  const [appliedFilterPushDateFrom, setAppliedFilterPushDateFrom] = useState('');
  const [appliedFilterPushDateTo, setAppliedFilterPushDateTo] = useState('');
  const [appliedFilterPriority, setAppliedFilterPriority] = useState<ProcessType | ''>('');
  const [appliedFilterName, setAppliedFilterName] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [rejectingOrderId, setRejectingOrderId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [dateRangeError, setDateRangeError] = useState('');

  const selectAllCheckboxRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFilterStatus(currentQueryStatus);
    setCurrentPage(1);
  }, [currentQueryStatus]);

  const notaryOrders = useMemo(
    () =>
      allOrders.filter((order) => order.productCategory === 'notary' && NOTARY_SOURCE_STATUSES.includes(order.status)),
    [allOrders],
  );
  const languageOptions = useMemo(
    () => (filterProduct ? getLanguageOptionsForProduct(filterProduct) : []),
    [filterProduct],
  );

  useEffect(() => {
    if (filterLanguage && !languageOptions.includes(filterLanguage)) {
      setFilterLanguage('');
    }
  }, [filterLanguage, languageOptions]);

  const filteredOrders = useMemo(() => {
    const trimmedName = appliedFilterName.trim().toLowerCase();

    const nextOrders = notaryOrders.filter((order) => {
      if (filterStatus && getNotaryVisibleStatus(order.status) !== filterStatus) return false;
      if (appliedFilterProduct && order.productName !== appliedFilterProduct) return false;
      if (appliedFilterProduct && appliedFilterLanguage && order.language !== appliedFilterLanguage) return false;
      if (appliedFilterDestination && getNotaryOrderDestination(order) !== appliedFilterDestination) return false;
      if (appliedFilterPriority && getNotaryOrderPriority(order) !== appliedFilterPriority) return false;
      const pushDate = getNotaryOrderPushDate(order);
      if (appliedFilterPushDateFrom && (!pushDate || pushDate < appliedFilterPushDateFrom)) return false;
      if (appliedFilterPushDateTo && (!pushDate || pushDate > appliedFilterPushDateTo)) return false;

      if (trimmedName) {
        const searchableKeyword = [
          order.licenseName,
          order.customerName,
          order.customerPassport,
          order.customerPhone,
          order.licenseNo,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!searchableKeyword.includes(trimmedName)) {
          return false;
        }
      }

      return true;
    });

    return [...nextOrders].sort((left, right) => {
      const leftPushTime = getNotaryOrderPushTimeValue(left);
      const rightPushTime = getNotaryOrderPushTimeValue(right);
      if (!leftPushTime) return rightPushTime ? 1 : right.orderId.localeCompare(left.orderId);
      if (!rightPushTime) return -1;
      return rightPushTime.localeCompare(leftPushTime) || right.orderId.localeCompare(left.orderId);
    });
  }, [
    appliedFilterLanguage,
    appliedFilterName,
    appliedFilterDestination,
    appliedFilterPushDateFrom,
    appliedFilterPushDateTo,
    appliedFilterPriority,
    appliedFilterProduct,
    filterStatus,
    notaryOrders,
  ]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [currentPage, filteredOrders, pageSize]);

  const activeBatchStatus: OrderStatus | null = filterStatus === 'in_production' ? 'in_production' : null;
  const showBatchSelection = activeBatchStatus !== null;
  const selectedOrderIdSet = useMemo(() => new Set(selectedOrderIds), [selectedOrderIds]);
  const selectableOrdersOnPage = useMemo(
    () =>
      activeBatchStatus
        ? paginatedOrders.filter((order) => getNotaryVisibleStatus(order.status) === activeBatchStatus)
        : [],
    [activeBatchStatus, paginatedOrders],
  );
  const selectableOrderIdsOnPage = useMemo(
    () => selectableOrdersOnPage.map((order) => order.orderId),
    [selectableOrdersOnPage],
  );
  const selectedOrders = useMemo(
    () =>
      activeBatchStatus
        ? filteredOrders.filter(
            (order) => getNotaryVisibleStatus(order.status) === activeBatchStatus && selectedOrderIdSet.has(order.orderId),
          )
        : [],
    [activeBatchStatus, filteredOrders, selectedOrderIdSet],
  );
  const selectedCountOnPage = useMemo(
    () => selectableOrderIdsOnPage.filter((orderId) => selectedOrderIdSet.has(orderId)).length,
    [selectableOrderIdsOnPage, selectedOrderIdSet],
  );
  const isAllSelectedOnPage =
    selectableOrderIdsOnPage.length > 0 && selectedCountOnPage === selectableOrderIdsOnPage.length;
  const isPartiallySelectedOnPage = selectedCountOnPage > 0 && !isAllSelectedOnPage;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = isPartiallySelectedOnPage;
    }
  }, [isPartiallySelectedOnPage]);

  useEffect(() => {
    setSelectedOrderIds((prev) => {
      if (!activeBatchStatus) {
        return prev.length === 0 ? prev : [];
      }

      return prev.filter((orderId) =>
        allOrders.some((order) => order.orderId === orderId && getNotaryVisibleStatus(order.status) === activeBatchStatus),
      );
    });
  }, [activeBatchStatus, allOrders]);

  const showRejectReasonColumn = filterStatus === 'rejected';
  const orderTableColumnCount = 6 + (showRejectReasonColumn ? 1 : 0) + (showBatchSelection ? 1 : 0);

  const applyOrderPatches = (patches: Record<string, Partial<Order>>) => {
    const failedUpdates: string[] = [];

    Object.entries(patches).forEach(([orderId, patch]) => {
      try {
        updateNotaryOfficeOrder(orderId, patch);
      } catch (error) {
        failedUpdates.push(orderId);
        console.error('[notary-download] Failed to persist notary order update', orderId, error);
      }
    });

    setAllOrders((prev) =>
      prev.map((order) => (patches[order.orderId] ? { ...order, ...patches[order.orderId] } : order)),
    );

    return failedUpdates.length === 0;
  };

  const getNotaryDownloadTemplate = () => NOTARY_DOWNLOAD_TEMPLATE_PATHS[0];

  const getExternalSourceOrder = (order: Order) => {
    if (!isExternalNotarySourceOrder(order)) {
      return undefined;
    }

    const sourceOrderId = getExternalNotarySourceOrderId(order);
    if (!sourceOrderId) {
      return undefined;
    }

    return getExternalNotaryOrders().find((item) => item.orderId === sourceOrderId);
  };

  const buildNotaryProductionZipBlob = async (order: Order) => {
    const externalSourceOrder = getExternalSourceOrder(order);
    if (externalSourceOrder) {
      const productionZip = new JSZip();
      const usedNames = new Set<string>();

      await Promise.all(
        externalSourceOrder.attachments.map(async (attachment) => {
          const resolvedSource = await resolveLocalImageSource(attachment.src);
          if (!resolvedSource) {
            return;
          }

          const response = await fetch(resolvedSource);
          if (!response.ok) {
            throw new Error(`Failed to fetch external attachment: ${attachment.key}`);
          }

          const baseName = buildExternalAttachmentFileName(attachment, resolvedSource);
          let nextName = baseName;
          let duplicateIndex = 2;
          while (usedNames.has(nextName)) {
            const extensionIndex = baseName.lastIndexOf('.');
            if (extensionIndex === -1) {
              nextName = `${baseName}_${duplicateIndex}`;
            } else {
              nextName = `${baseName.slice(0, extensionIndex)}_${duplicateIndex}${baseName.slice(extensionIndex)}`;
            }
            duplicateIndex += 1;
          }
          usedNames.add(nextName);

          productionZip.file(nextName, await response.arrayBuffer());
        }),
      );

      return productionZip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: {
          level: 6,
        },
      });
    }

    const template = getNotaryDownloadTemplate();
    const response = await fetch(template.path);

    if (!response.ok) {
      throw new Error(`Failed to fetch notary production template: ${response.status}`);
    }

    const context = getNotaryProductionFileContext(order);
    const templateZip = await JSZip.loadAsync(await response.arrayBuffer());
    const productionZip = new JSZip();
    const copyTasks: Array<Promise<void>> = [];

    templateZip.forEach((relativePath, zipEntry) => {
      const nextPath = renameNotaryTemplatePath(relativePath, context);

      if (zipEntry.dir) {
        productionZip.folder(nextPath);
        return;
      }

      copyTasks.push(
        zipEntry.async('uint8array').then((content) => {
          productionZip.file(nextPath, content, {
            date: zipEntry.date,
            comment: zipEntry.comment,
            unixPermissions: zipEntry.unixPermissions,
            dosPermissions: zipEntry.dosPermissions,
            createFolders: true,
          });
        }),
      );
    });

    await Promise.all(copyTasks);

    return productionZip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: {
        level: 6,
      },
    });
  };

  const triggerNotaryZipDownload = (downloadUrl: string, filename: string) => {
    const downloadLink = document.createElement('a');
    downloadLink.href = new URL(downloadUrl, window.location.origin).href;
    downloadLink.download = filename;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
  };

  const buildProductionOrderPatch = (order: Order, action: string): Partial<Order> => {
    const currentTime = getCurrentTimestamp();

    return {
      status: 'in_production',
      updatedAt: currentTime,
      logs: [
        ...order.logs,
        {
          time: currentTime,
          operator: '公证专员',
          action,
        },
      ],
    };
  };

  const buildCompletedOrderPatch = (order: Order, completedAt = getCurrentTimestamp()): Partial<Order> => {
    const currentTime = completedAt;

    return {
      status: 'completed',
      updatedAt: currentTime,
      logs: [
        ...order.logs,
        {
          time: currentTime,
          operator: '公证专员',
          action: '公证处制作完成',
        },
      ],
    };
  };

  const handleStatusChange = (status: OrderStatus | '') => {
    setFilterStatus(status);
    setSearchParams(status ? { status } : {});
    setCurrentPage(1);
  };

  const handleSearch = () => {
    if (filterPushDateFrom && filterPushDateTo && filterPushDateFrom > filterPushDateTo) {
      setDateRangeError('开始日期不能晚于结束日期');
      return;
    }
    setDateRangeError('');
    setAppliedFilterProduct(filterProduct);
    setAppliedFilterLanguage(filterProduct ? filterLanguage : '');
    setAppliedFilterDestination(filterDestination);
    setAppliedFilterPushDateFrom(filterPushDateFrom);
    setAppliedFilterPushDateTo(filterPushDateTo);
    setAppliedFilterPriority(filterPriority);
    setAppliedFilterName(filterName);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setDateRangeError('');
    setFilterProduct('');
    setFilterLanguage('');
    setFilterDestination('');
    setFilterPushDateFrom('');
    setFilterPushDateTo('');
    setFilterPriority('');
    setFilterName('');
    setAppliedFilterProduct('');
    setAppliedFilterLanguage('');
    setAppliedFilterDestination('');
    setAppliedFilterPushDateFrom('');
    setAppliedFilterPushDateTo('');
    setAppliedFilterPriority('');
    setAppliedFilterName('');
    setCurrentPage(1);
  };

  const removeAppliedFilter = (key: 'product' | 'language' | 'priority' | 'destination' | 'keyword' | 'date') => {
    if (key === 'product') {
      setFilterProduct('');
      setFilterLanguage('');
      setAppliedFilterProduct('');
      setAppliedFilterLanguage('');
    } else if (key === 'language') {
      setFilterLanguage('');
      setAppliedFilterLanguage('');
    } else if (key === 'priority') {
      setFilterPriority('');
      setAppliedFilterPriority('');
    } else if (key === 'destination') {
      setFilterDestination('');
      setAppliedFilterDestination('');
    } else if (key === 'keyword') {
      setFilterName('');
      setAppliedFilterName('');
    } else {
      setFilterPushDateFrom('');
      setFilterPushDateTo('');
      setAppliedFilterPushDateFrom('');
      setAppliedFilterPushDateTo('');
    }
    setCurrentPage(1);
    setSelectedOrderIds([]);
    setDateRangeError('');
  };

  const handleProduceAndDownload = async (orderId: string) => {
    const targetOrder = allOrders.find((order) => order.orderId === orderId);
    if (!targetOrder) return;

    try {
      const blob = await buildNotaryProductionZipBlob(targetOrder);
      const downloadUrl = window.URL.createObjectURL(blob);

      const externalSourceOrder = getExternalSourceOrder(targetOrder);
      triggerNotaryZipDownload(
        downloadUrl,
        externalSourceOrder ? buildExternalNotaryZipFilename(externalSourceOrder) : buildNotaryZipFilename(targetOrder),
      );
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 0);
    } catch (error) {
      console.error('[notary-download] Failed to start zip download', error);
      window.alert('压缩包下载启动失败，请稍后重试');
      return;
    }

    applyOrderPatches({
      [orderId]: buildProductionOrderPatch(targetOrder, '下载制作文件'),
    });
  };

  const handleMarkCompleted = (orderId: string) => {
    const targetOrder = allOrders.find((order) => order.orderId === orderId);
    if (!targetOrder) return;
    const completedAt = getCurrentTimestamp();
    const completedPatch = buildCompletedOrderPatch(targetOrder, completedAt);

    applyOrderPatches({
      [orderId]: completedPatch,
    });
    syncNotaryOfficeCompletionToManagement(
      {
        ...targetOrder,
        ...completedPatch,
      } as Order,
      {
        operator: '公证专员',
        completedAt,
      },
    );
  };

  const handleRejectOrder = () => {
    const targetOrder = allOrders.find((order) => order.orderId === rejectingOrderId);
    const reason = rejectReason.trim();
    if (!targetOrder || !reason) return;

    const rejectedAt = getCurrentTimestamp();
    const rejectedPatch: Partial<Order> = {
      status: 'rejected',
      rejectReason: reason,
      remark: reason,
      updatedAt: rejectedAt,
      logs: [
        ...targetOrder.logs,
        {
          time: rejectedAt,
          operator: '公证专员',
          action: `公证处审核驳回：${reason}`,
        },
      ],
    };
    const rejectedOrder = { ...targetOrder, ...rejectedPatch } as Order;

    applyOrderPatches({ [targetOrder.orderId]: rejectedPatch });
    syncNotaryOfficeRejectionToManagement(rejectedOrder, {
      rejectReason: reason,
      operator: '公证专员',
      rejectedAt,
    });
    syncNotaryOfficeRejectionToExternalOrder(rejectedOrder, {
      rejectReason: reason,
      operator: '公证专员',
      rejectedAt,
    });
    setSelectedOrderIds((prev) => prev.filter((orderId) => orderId !== targetOrder.orderId));
    setRejectingOrderId('');
    setRejectReason('');
  };

  const handleToggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((item) => item !== orderId) : [...prev, orderId],
    );
  };

  const handleToggleSelectAllOnPage = () => {
    if (selectableOrderIdsOnPage.length === 0) return;

    setSelectedOrderIds((prev) => {
      const next = new Set(prev);

      if (isAllSelectedOnPage) {
        selectableOrderIdsOnPage.forEach((orderId) => next.delete(orderId));
      } else {
        selectableOrderIdsOnPage.forEach((orderId) => next.add(orderId));
      }

      return Array.from(next);
    });
  };

  const handleBatchMarkCompleted = () => {
    if (selectedOrders.length === 0) {
      window.alert('请先选择制作中的订单');
      return;
    }

    const completedPatches = Object.fromEntries(
      selectedOrders.map((order) => {
        const completedAt = getCurrentTimestamp();
        const completedPatch = buildCompletedOrderPatch(order, completedAt);

        syncNotaryOfficeCompletionToManagement(
          {
            ...order,
            ...completedPatch,
          } as Order,
          {
            operator: '公证专员',
            completedAt,
          },
        );

        return [order.orderId, completedPatch];
      }),
    );

    applyOrderPatches(completedPatches);
    setSelectedOrderIds([]);
  };

  const handleBatchProduceAndDownload = async () => {
    if (selectedOrders.length === 0) {
      window.alert('请先选择制作中的订单');
      return;
    }

    try {
      await Promise.all(
        selectedOrders.map(async (order) => {
          const blob = await buildNotaryProductionZipBlob(order);
          const downloadUrl = window.URL.createObjectURL(blob);
          const externalSourceOrder = getExternalSourceOrder(order);

          triggerNotaryZipDownload(
            downloadUrl,
            externalSourceOrder ? buildExternalNotaryZipFilename(externalSourceOrder) : buildNotaryZipFilename(order),
          );
          window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 0);
        }),
      );
    } catch (error) {
      console.error('[notary-download] Failed to start batch zip download', error);
      window.alert('压缩包下载启动失败，请稍后重试');
      return;
    }

    applyOrderPatches(
      Object.fromEntries(
        selectedOrders.map((order) => [
          order.orderId,
          buildProductionOrderPatch(order, '批量下载制作文件'),
        ]),
      ),
    );
    setSelectedOrderIds([]);
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { '': notaryOrders.length };
    NOTARY_VISIBLE_STATUSES.forEach((status) => {
      counts[status] = notaryOrders.filter((order) => getNotaryVisibleStatus(order.status) === status).length;
    });
    return counts;
  }, [notaryOrders]);

  const statusTabs: Array<{ label: string; value: OrderStatus | '' }> = [
    ...NOTARY_STATUS_LABELS,
  ];

  const activeFilterCount = [
    appliedFilterProduct,
    appliedFilterProduct ? appliedFilterLanguage : '',
    appliedFilterPriority,
    appliedFilterName.trim(),
    appliedFilterDestination,
    appliedFilterPushDateFrom,
    appliedFilterPushDateTo,
  ].filter(Boolean).length;

  const appliedFilterChips = [
    ...(appliedFilterProduct ? [{ key: 'product' as const, label: `产品：${appliedFilterProduct}` }] : []),
    ...(appliedFilterLanguage ? [{ key: 'language' as const, label: `语言：${appliedFilterLanguage}` }] : []),
    ...(appliedFilterPriority ? [{ key: 'priority' as const, label: `优先级：${NOTARY_PRIORITY_LABELS[appliedFilterPriority]}` }] : []),
    ...(appliedFilterDestination ? [{ key: 'destination' as const, label: `目的地：${appliedFilterDestination}` }] : []),
    ...(appliedFilterName.trim() ? [{ key: 'keyword' as const, label: `关键字：${appliedFilterName.trim()}` }] : []),
    ...(appliedFilterPushDateFrom || appliedFilterPushDateTo
      ? [{ key: 'date' as const, label: `送审日期：${appliedFilterPushDateFrom || '不限'} 至 ${appliedFilterPushDateTo || '不限'}` }]
      : []),
  ];

  const hasAppliedFilters = appliedFilterChips.length > 0;

  const destinationOptions = useMemo(
    () => Array.from(new Set(notaryOrders.map(getNotaryOrderDestination).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'zh-CN')),
    [notaryOrders],
  );

  return (
    <div className="app-main animate-fadeIn order-list-page notary-order-list-page">
      <div className="app-topbar">
        <div className="order-list-topbar">
          <div className="app-topbar__breadcrumb">
            后台管理
            <span>/</span>
            公证订单
          </div>
          <div className="order-list-topbar__accent" />
        </div>
        <h1 className="app-topbar__title">公证订单</h1>
      </div>

      <div className="order-list-shell">
        <div className="order-filter-panel">
          <div className="order-filter-panel__header">
            <div>
              <div className="order-filter-panel__title">筛选条件</div>
            </div>
            <div className="order-filter-panel__summary">
              <span className="order-filter-panel__summary-main">共 {filteredOrders.length} 条结果</span>
              <span>{filterStatus ? `当前状态：${NOTARY_STATUS_LABELS.find((item) => item.value === filterStatus)?.label || ''}` : '当前状态：全部'}</span>
              <span>{hasAppliedFilters ? `已生效 ${activeFilterCount} 项筛选` : '当前未启用筛选条件'}</span>
            </div>
          </div>

          {appliedFilterChips.length > 0 && (
            <div className="notary-order-filter-chips" aria-label="已生效筛选条件">
              {appliedFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="notary-order-filter-chip"
                  aria-label={`移除${chip.label}`}
                  onClick={() => removeAppliedFilter(chip.key)}
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" className="notary-order-filter-clear" onClick={handleReset}>清除全部筛选</button>
            </div>
          )}

          <div className="order-filter-grid notary-order-filter-grid">
            <div className="form-group order-filter-field notary-filter-field--product">
              <label className="form-label">产品</label>
              <select className="form-select" value={filterProduct} onChange={(event) => setFilterProduct(event.target.value)}>
                <option value="">{t('common.all')}</option>
                {NOTARY_PRODUCT_OPTIONS.map((product) => (
                  <option key={product} value={product}>
                    {product}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group order-filter-field notary-filter-field--priority">
              <label className="form-label">优先级</label>
              <select
                className="form-select"
                value={filterPriority}
                onChange={(event) => setFilterPriority(event.target.value as ProcessType | '')}
              >
                <option value="">{t('common.all')}</option>
                {NOTARY_PRIORITY_OPTIONS.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group order-filter-field notary-filter-field--destination">
              <label className="form-label">目的地国家</label>
              <select className="form-select" value={filterDestination} onChange={(event) => setFilterDestination(event.target.value)}>
                <option value="">{t('common.all')}</option>
                {destinationOptions.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </div>

            <div className="form-group order-filter-field notary-filter-field--language">
              <label className="form-label">语言</label>
              <select
                className="form-select"
                value={filterLanguage}
                disabled={!filterProduct}
                onChange={(event) => setFilterLanguage(event.target.value)}
              >
                <option value="">{filterProduct ? t('common.all') : '请先选择产品'}</option>
                {languageOptions.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group order-filter-field notary-order-list__name-filter notary-filter-field--keyword">
              <label className="form-label">关键字</label>
              <input
                className="form-input"
                value={filterName}
                placeholder="请输入姓名、身份证号、手机号"
                onChange={(event) => setFilterName(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') handleSearch(); }}
                aria-label="按姓名、证件号或手机号搜索"
              />
            </div>

            <div className="order-filter-field order-filter-field--span-2 notary-filter-field--date">
              <label className="form-label">送审日期</label>
              <div className="order-filter-range">
                <input className="form-input" type="date" aria-label="送审开始日期" value={filterPushDateFrom} onChange={(event) => { setFilterPushDateFrom(event.target.value); setDateRangeError(''); }} />
                <span>至</span>
                <input className="form-input" type="date" aria-label="送审结束日期" value={filterPushDateTo} onChange={(event) => { setFilterPushDateTo(event.target.value); setDateRangeError(''); }} />
              </div>
              {dateRangeError && <span className="notary-order-filter-error" role="alert">{dateRangeError}</span>}
            </div>

            <div className="order-filter-actions order-filter-actions--inline notary-order-list__filter-actions notary-filter-field--actions">
              <button type="button" className="btn btn--primary" onClick={handleSearch}>
                搜索
              </button>
              <button type="button" className="btn btn--secondary" onClick={handleReset}>
                重置
              </button>
            </div>
          </div>
        </div>

        <div className="card order-list-card">
          <div className="order-list-card__tabs-row">
            <div className="tabs order-list-tabs">
              {statusTabs.map((tab) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={filterStatus === tab.value}
                  key={tab.value || 'all'}
                  className={`tabs__item ${filterStatus === tab.value ? 'tabs__item--active' : ''}`}
                  onClick={() => handleStatusChange(tab.value)}
                >
                  {tab.label}
                  <span className="order-list-tabs__count">{statusCounts[tab.value || ''] || 0}</span>
                </button>
              ))}
            </div>

            {filterStatus === 'in_production' && (
              <div className="order-list-tabs__action notary-order-list__batch-action">
                <span className="notary-order-list__batch-summary">
                  已选择 <strong>{selectedOrders.length}</strong> 条认证中订单
                </span>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={selectedOrders.length === 0}
                  onClick={handleBatchMarkCompleted}
                >
                  批量办结
                </button>
              </div>
            )}
          </div>

          <div className="table-wrapper">
            <table className="data-table order-list-table notary-order-list-table">
              <colgroup>
                {showBatchSelection && <col className="notary-order-list-table__col--selection" />}
                <col className="notary-office-list-table__col--order" />
                <col className="notary-office-list-table__col--date" />
                <col className="notary-office-list-table__col--type" />
                <col className="notary-office-list-table__col--country" />
                {showRejectReasonColumn && <col className="notary-order-list-table__col--reject" />}
                <col className="notary-order-list-table__col--status" />
                <col className="notary-order-list-table__col--actions" />
              </colgroup>
              <thead>
                <tr>
                  {showBatchSelection && (
                    <th style={{ width: 56, textAlign: 'center' }}>
                      <input
                        ref={selectAllCheckboxRef}
                        type="checkbox"
                        checked={isAllSelectedOnPage}
                        disabled={selectableOrderIdsOnPage.length === 0}
                        onChange={handleToggleSelectAllOnPage}
                        aria-label="Select all current page orders"
                      />
                    </th>
                  )}
                  <th>订单信息</th>
                  <th>送审日期</th>
                  <th>认证类型</th>
                  <th>目的地国家</th>
                  {showRejectReasonColumn && <th style={{ minWidth: '240px' }}>驳回原因</th>}
                  <th>{t('order.field.status')}</th>
                  <th>{t('common.operate')}</th>
                </tr>
              </thead>

              <tbody>
                {paginatedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={orderTableColumnCount} className="empty-state">
                      <div className="notary-order-empty-state">
                        <div className="notary-order-empty-state__icon" aria-hidden="true">⌕</div>
                        <h3>{hasAppliedFilters ? '没有找到符合条件的订单' : `${NOTARY_STATUS_LABELS.find((item) => item.value === filterStatus)?.label || '当前状态'}暂无订单`}</h3>
                        <p>{hasAppliedFilters ? '请调整筛选条件，或清除筛选后重试。' : '切换订单状态或公证类型后可查看其他订单。'}</p>
                        {hasAppliedFilters ? (
                          <button type="button" className="btn btn--secondary" onClick={handleReset}>重置筛选</button>
                        ) : (
                          <button type="button" className="btn btn--secondary" onClick={() => handleStatusChange('')}>查看全部订单</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => {
                    const visibleStatus = getNotaryVisibleStatus(order.status);

                    return (
                      <tr key={order.orderId} className="order-list-row">
                        {showBatchSelection && (
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={selectedOrderIdSet.has(order.orderId)}
                              onChange={() => handleToggleOrderSelection(order.orderId)}
                              aria-label={`选择订单 ${order.orderId}`}
                            />
                          </td>
                        )}

                        <td>
                          <div className="notary-order-list__order-id" title={order.orderId}>{order.orderId}</div>
                        </td>

                        <td>
                          <span className="notary-order-list__date">{getNotaryOrderPushDate(order) || '—'}</span>
                        </td>

                        <td>
                          <div className="notary-order-list__certification">
                            <div className="notary-order-list__applicant">
                              <strong>{order.licenseName || order.customerName || '—'}</strong>
                              <span className={`notary-order-list__priority-dot notary-order-list__priority-dot--${getNotaryOrderPriority(order)}`} aria-hidden="true" />
                              <span className="notary-order-list__priority-label">{getNotaryOrderPriorityLabel(order)}</span>
                            </div>
                            <div className="notary-order-list__license-no">{order.licenseNo || order.customerPassport || '—'}</div>
                            <div className="notary-order-list__product-name">{order.productName || '—'}</div>
                            <span className="notary-order-list__language-tag">{order.language || '—'}</span>
                          </div>
                        </td>

                        <td>
                          <span className="notary-order-list__country-tag">{getNotaryOrderDestination(order) || '国家未设置'}</span>
                        </td>

                        {showRejectReasonColumn && (
                          <td>
                            <div style={{ fontSize: '13px', lineHeight: '1.7', color: 'var(--color-text-primary)' }}>
                              {getRejectReason(order)}
                            </div>
                          </td>
                        )}

                        <td>
                          <span className={`${getNotaryStatusTagClass(visibleStatus)} notary-order-list__status-tag notary-order-list__status-tag--${visibleStatus}`}>
                            {visibleStatus === 'completed'
                              ? '已办结'
                              : visibleStatus === 'in_production'
                                ? '认证中'
                                : t(`order.status.${visibleStatus}`)}
                          </span>
                        </td>

                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {order.status === 'pending_review' && (
                              <button
                                type="button"
                                className="btn btn--warning btn--sm"
                                onClick={() => navigate(`/notary/orders/${order.orderId}/preview`)}
                              >
                                预览审核
                              </button>
                            )}

                            {visibleStatus === 'in_production' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn--warning btn--sm"
                                  onClick={() => void handleProduceAndDownload(order.orderId)}
                                >
                                  下载资料
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--primary btn--sm"
                                  onClick={() => handleMarkCompleted(order.orderId)}
                                >
                                  已办结
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--danger btn--sm"
                                  onClick={() => { setRejectingOrderId(order.orderId); setRejectReason(''); }}
                                >
                                  驳回
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div style={{ padding: '0 24px' }}>
            <ListUnifiedPagination
              total={filteredOrders.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
      </div>
      {rejectingOrderId && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setRejectingOrderId(''); }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="notary-reject-title">
            <header className="modal__header">
              <h2 id="notary-reject-title" className="modal__title">驳回订单</h2>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setRejectingOrderId('')}>关闭</button>
            </header>
            <div className="modal__body">
              <p>请填写驳回原因，提交后会同步给相关同事。</p>
              <label className="form-label form-label--required" htmlFor="notary-reject-reason">驳回原因</label>
              <textarea
                id="notary-reject-reason"
                className="form-textarea"
                rows={5}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                placeholder="请填写需要补充或修改的资料"
              />
            </div>
            <footer className="modal__footer">
              <button type="button" className="btn btn--secondary" onClick={() => setRejectingOrderId('')}>取消</button>
              <button type="button" className="btn btn--danger" disabled={!rejectReason.trim()} onClick={handleRejectOrder}>确认驳回</button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};

export default NotaryOrderList;
