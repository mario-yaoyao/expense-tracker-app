import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

import { deleteExpenseAsync, getExpenseByIdAsync } from "../../api/expense";
import { useAuth } from "../../hooks/useAuth";
import { StatusBadge } from "../../utils/helper";
import { formatDate } from "../../utils/format";
import type { TExpenseDetails } from "../../types/expense";
import Title from "../ui/Title";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import ExpenseForm from "./ExpenseForm";
import Confirmation from "../ui/Confirmation";
import Skeleton from "../ui/Sekeleton";
import ErrorState from "../ui/ErrorState";
import EmptyState from "../ui/EmptyState";
import "../../styles/expense/expense-details.scss";

const ExpenseDetails = ({ expenseId }: TExpenseDetails) => {
  const queryClient = useQueryClient();
  const { user, isUser, isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] =
    useState(false);

  const openUpdateModal = () => setIsUpdateModalOpen(true);
  const closeUpdateModal = () => setIsUpdateModalOpen(false);
  const openDeleteConfirmation = () => setIsDeleteConfirmationOpen(true);
  const closeDeleteConfirmation = () => setIsDeleteConfirmationOpen(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["expense", expenseId],
    queryFn: async () => {
      const response = await getExpenseByIdAsync(expenseId);
      return response.data;
    },
  });

  const mutation = useMutation({
    mutationFn: () => deleteExpenseAsync(expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      });

      toast.success("Expense deleted successfully");
      navigate({ to: "/expense" });
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        if (error.response?.data.errors) {
          toast.error(error.response.data.errors);
        } else {
          toast.error(error.response?.data.errorMessage);
        }
      }
    },
  });

  const details = [
    ...(isSuperAdmin
      ? [
          {
            label: "Status",
            value: <StatusBadge isActive={!data?.isDeleted} />,
          },
          {
            label: "ID",
            value: data?.id || "—",
          },
          {
            label: "Username",
            value: data?.username || "—",
          },
          {
            label: "Full Name",
            value: data?.fullName || "—",
          },
        ]
      : []),
    {
      label: "Category Name",
      value: data?.categoryName?.trim() || "—",
    },
    {
      label: "Amount",
      value: `₱${data?.amount.toLocaleString()}`,
      className: "amount",
    },
    {
      label: "Description",
      value: data?.description?.trim() || "—",
      className: "description",
    },
    {
      label: "Recurring Transaction",
      value:
        data?.isRecurring === true
          ? "Yes"
          : data?.isRecurring === false
            ? "No"
            : "—",
      className: "description",
    },
    {
      label: "Created At",
      value: formatDate(data?.createdAt),
    },
    {
      label: "Updated At",
      value: formatDate(data?.updatedAt),
    },
  ];

  if (!data) {
    return (
      <div className="expense-details-section error">
        <Title text="Expense Details" />
        <div className="expense-details">
          <EmptyState />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="expense-details-section error">
        <Title text="Expense Details" />
        <div className="expense-details">
          <ErrorState />
        </div>
      </div>
    );
  }

  return (
    <section className="expense-details-section">
      <Title text="Expense Details" />
      <div className="expense-details">
        <div className="details-wrapper">
          {details.map((detail) => (
            <div
              key={detail.label}
              className={`detail-group ${detail.className ?? ""}`}
            >
              <label>{detail.label}</label>
              {isLoading ? (
                <Skeleton
                  width={detail.label === "Description" ? "90%" : "30%"}
                />
              ) : (
                <div className="detail-value">{detail.value}</div>
              )}
            </div>
          ))}
        </div>
        {isUser && !data?.isDeleted && Number(user?.id) === data?.userId && (
          <div className="btn-actions">
            <Button
              key="warning"
              label="Update Expense"
              style="warning"
              compactOnMobile={true}
              onClickFn={openUpdateModal}
            />
            <Button
              key="danger"
              label="Delete Expense"
              style="danger"
              compactOnMobile={true}
              onClickFn={openDeleteConfirmation}
            />
          </div>
        )}
      </div>
      <Modal
        isOpen={isUpdateModalOpen}
        title="Update Expense"
        onClose={closeUpdateModal}
      >
        <ExpenseForm
          data={data}
          action="update"
          closeModalFn={closeUpdateModal}
        />
      </Modal>
      <Confirmation
        isOpen={isDeleteConfirmationOpen}
        description="Are you sure you want to delete this expense record?"
        onSubmitFn={() => mutation.mutate()}
        onClose={closeDeleteConfirmation}
        isDisabled={mutation.isPending}
      />
    </section>
  );
};

export default ExpenseDetails;
