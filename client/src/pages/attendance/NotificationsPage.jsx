import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Eye,
  RotateCw,
  RotateCcw,
  CheckCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import Card from '../../components/common/Card';
import { getTodayISTKey } from '../../utils/attendanceHelpers';
import { useToast } from '../../hooks/useToast';

export const NotificationsPage = () => {
  const toast = useToast();
  const todayKey = getTodayISTKey();

  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [viewModal, setViewModal] = useState({ open: false, item: null });
  const [retryingId, setRetryingId] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit };
      if (statusFilter) params.status = statusFilter;
      if (channelFilter) params.channel = channelFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await attendanceService.getNotifications(params);
      setNotifications(res.data.notifications || []);
      setPagination(res.data.pagination || { total: 0, totalPages: 1 });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load notifications';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, channelFilter, startDate, endDate, toast]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, channelFilter, startDate, endDate]);

  const handleView = async (item) => {
    setViewModal({ open: true, item });
    if (!item.isRead) {
      try {
        await attendanceService.markNotificationRead(item._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
      } catch {
        // Non-blocking UI convenience
      }
    }
  };

  const handleRetry = async (item) => {
    try {
      setRetryingId(item._id);
      const res = await attendanceService.retryNotification(item._id);
      const updated = res.data;
      toast.info(res.message || `Retry finished with status '${updated.status}'`);
      setNotifications((prev) => prev.map((n) => (n._id === item._id ? updated : n)));
      if (viewModal.open && viewModal.item?._id === item._id) {
        setViewModal({ open: true, item: updated });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Retry failed');
    } finally {
      setRetryingId(null);
    }
  };

  const handleReset = () => {
    setStatusFilter('');
    setChannelFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const columns = [
    {
      header: 'Date (IST)',
      accessor: 'date',
      render: (row) => (
        <span className="font-mono text-xs text-slate-700">
          {row.metadata?.dateKey || (row.date ? String(row.date).slice(0, 10) : '-')}
        </span>
      )
    },
    {
      header: 'Student & Guardian',
      accessor: 'recipient',
      render: (row) => {
        const stu = row.recipient?.student;
        return (
          <div className="text-xs">
            <p className="font-semibold text-slate-900">
              {stu ? `${stu.firstName} ${stu.lastName} (${stu.studentId})` : row.recipient?.name}
            </p>
            <p className="text-[11px] text-slate-400">
              Guardian: {row.recipient?.name || '-'}
              {row.recipient?.email ? ` • ${row.recipient.email}` : ' • No email'}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Channel',
      accessor: 'channel',
      render: (row) => (
        <Badge variant={row.channel === 'email' ? 'primary' : 'default'} size="sm">
          {row.channel}
        </Badge>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={row.status} dot size="sm">
            {row.status}
          </Badge>
          {!row.isRead && (
            <span className="w-2 h-2 rounded-full bg-brand-600" title="Unread" />
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" icon={Eye} onClick={() => handleView(row)}>
            View
          </Button>
          {(row.status === 'failed' || row.status === 'skipped') && (
            <Button
              variant="secondary"
              size="sm"
              icon={RotateCw}
              isLoading={retryingId === row._id}
              onClick={() => handleRetry(row)}
            >
              Retry
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Absence Notifications
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track guardian absence emails and in-app alerts, inspect errors, and retry failed deliveries
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={RotateCw}
          onClick={fetchNotifications}
          isLoading={loading}
        >
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <Select
            label="Delivery Status"
            placeholder="All Statuses"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'sent', label: 'Sent' },
              { value: 'failed', label: 'Failed' },
              { value: 'skipped', label: 'Skipped (In-App)' },
              { value: 'pending', label: 'Pending' }
            ]}
          />
          <Select
            label="Channel"
            placeholder="All Channels"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            options={[
              { value: 'email', label: 'Email' },
              { value: 'in-app', label: 'In-App' }
            ]}
          />
          <Input
            label="From Date"
            type="date"
            max={todayKey}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="To Date"
            type="date"
            max={todayKey}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <div>
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchNotifications}>
            Retry
          </Button>
        </div>
      )}

      <Table
        columns={columns}
        data={notifications}
        isLoading={loading}
        emptyMessage="No attendance notifications found matching your filters."
      />

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span className="ml-2">Total: {pagination.total}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            icon={ChevronLeft}
          >
            Prev
          </Button>
          <span className="font-medium text-slate-700 px-2">
            Page {page} of {pagination.totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage((p) => p + 1)}
          >
            <span className="inline-flex items-center gap-1">
              Next
              <ChevronRight className="w-4 h-4" />
            </span>
          </Button>
        </div>
      </div>

      {/* Message Viewer Modal */}
      <Modal
        isOpen={viewModal.open}
        onClose={() => setViewModal({ open: false, item: null })}
        title={viewModal.item?.title || 'Notification Details'}
        size="md"
      >
        {viewModal.item && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={viewModal.item.status} dot size="sm">
                {viewModal.item.status}
              </Badge>
              <Badge variant="default" size="sm">
                Channel: {viewModal.item.channel}
              </Badge>
              {viewModal.item.isRead && (
                <Badge variant="success" size="sm">
                  <CheckCheck className="w-3 h-3" /> Read
                </Badge>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
              {viewModal.item.message}
            </div>

            {viewModal.item.error && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                <p className="font-semibold flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  Delivery Note / Error
                </p>
                <p className="mt-1">{viewModal.item.error}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              {(viewModal.item.status === 'failed' || viewModal.item.status === 'skipped') && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={RotateCw}
                  isLoading={retryingId === viewModal.item._id}
                  onClick={() => handleRetry(viewModal.item)}
                >
                  Retry Email
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewModal({ open: false, item: null })}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default NotificationsPage;
