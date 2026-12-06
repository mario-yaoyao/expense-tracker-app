import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";

import { deleteCategoryAsync, getCategoryByIdAsync } from "../../api/category";
import { useAuth } from "../../hooks/useAuth";
import { getTypeBadge, StatusBadge } from "../../utils/helper";
import { formatDate } from "../../utils/format";
import type { TCategoryDetails } from "../../types/category";
import Title from "../ui/Title";
import Button from "../ui/Button";
import Confirmation from "../ui/Confirmation";
import CategoryForm from "./CategoryForm";
import Modal from "../ui/Modal";
import Skeleton from "../ui/Sekeleton";
import EmptyState from "../ui/EmptyState";
import ErrorState from "../ui/ErrorState";
import "../../styles/category/category-details.scss";

const CategoryDetails = ({ categoryId }: TCategoryDetails) => {
  const queryClient = useQueryClient();
  const { user, isUser, isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] =
    useState(false);

  const categoryIdNum = Number(categoryId);
  const openUpdateModal = () => setIsUpdateModalOpen(true);
  const closeUpdateModal = () => setIsUpdateModalOpen(false);
  const openDeleteConfirmation = () => setIsDeleteConfirmationOpen(true);
  const closeDeleteConfirmation = () => setIsDeleteConfirmationOpen(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["category", categoryIdNum],
    queryFn: async () => {
      const response = await getCategoryByIdAsync(categoryIdNum);
      return response.data;
    },
  });

  const mutation = useMutation({
    mutationFn: () => deleteCategoryAsync(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      });

      toast.success("Category record deleted successfully");
      navigate({ to: "/categories" });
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
            label: "Username",
            value: data?.username || "—",
          },
        ]
      : []),
    {
      label: "Name",
      value: data?.name?.trim() || "—",
    },
    {
      label: "Type",
      value: getTypeBadge(data?.type) || "—",
      isBadge: true,
    },
    ...(data?.type !== 1
      ? [
          {
            label: "Budget Amount",
            value: `₱${data?.budgetAmount?.toLocaleString()}`,
            className: "amount",
          },
          {
            label: "Spent",
            value: `₱${(data?.totalSpent ?? 0).toLocaleString()}`,
            className: "amount",
          },
          {
            label: "Remaining",
            value: `₱${data?.remaining?.toLocaleString()}`,
            className: "amount",
          },
        ]
      : []),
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
      <div className="category-details-section error">
        <Title text="Category Details" />
        <div className="category-details">
          <EmptyState />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="category-details-section error">
        <Title text="Category Details" />
        <div className="category-details">
          <ErrorState />
        </div>
      </div>
    );
  }

  return (
    <section className="category-details-section">
      <Title text="Category Details" />
      <div className="category-details">
        <div className="details-wrapper">
          {details.map((detail) => (
            <div
              key={detail.label}
              className={`detail-group ${detail.isBadge ? "badge-group" : ""} `}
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
        {isUser && !data.isDeleted && Number(user?.id) === data.userId && (
          <div className="btn-actions">
            <Button
              key="warning"
              label="Update Category"
              style="warning"
              compactOnMobile={true}
              onClickFn={openUpdateModal}
            />
            <Button
              key="danger"
              label="Delete Category"
              style="danger"
              compactOnMobile={true}
              onClickFn={openDeleteConfirmation}
            />
          </div>
        )}
      </div>
      <Modal
        isOpen={isUpdateModalOpen}
        title="Add Expense"
        onClose={closeUpdateModal}
      >
        <CategoryForm
          data={data}
          action="update"
          closeModalFn={closeUpdateModal}
        />
      </Modal>
      <Confirmation
        isOpen={isDeleteConfirmationOpen}
        description="Are you sure you want to delete this category record?"
        onSubmitFn={() => mutation.mutate()}
        onClose={closeDeleteConfirmation}
        isDisabled={mutation.isPending}
      />
    </section>
  );
};

export default CategoryDetails;
