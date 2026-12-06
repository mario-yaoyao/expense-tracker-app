import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

import { addCategoryAsync, updateCategoryAsync } from "../../api/category";
import { addUpdateCategorySchema } from "../../schemas/category";
import { getFieldError } from "../../utils/auth";
import { formatWord } from "../../utils/format";
import { typeOptions } from "../../constants/category";
import type { TCategoryForm } from "../../types/category";
import type { TErrors, TOption } from "../../types/ui";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Dropdown from "../ui/Dropdown";
import ErrorMessage from "../ui/ErrorMessage";
// import Checkbox from "../ui/Checkbox";
import "../../styles/expense/expense-form.scss";

const CategoryForm = ({ data, action, closeModalFn }: TCategoryForm) => {
  const queryClient = useQueryClient();

  const [errors, setErrors] = useState<TErrors[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedType, setSelectedType] = useState<number | undefined>(
    data?.type,
  );

  const nameError = getFieldError("name", errors);
  const typeError = getFieldError("type", errors);
  const budgetAmountError = getFieldError("budgetAmount", errors);

  const isUpdate = action === "update";

  const title = `${formatWord(action)} Category`;

  const description = isUpdate
    ? "Update the category details below."
    : "Enter the category details below.";

  const submitLabel = isUpdate ? "Update Category" : "Add Category";

  const submitCategory = async (formData: FormData) => {
    setErrors([]);
    setErrorMessage("");

    const type = isUpdate ? (data?.type ?? 0) : Number(formData.get("type"));

    const payload = {
      Name: formData.get("name") as string,
      Type: type,
      BudgetAmount:
        type === 0 ? Number(formData.get("budgetAmount")) : undefined,
    };

    const validation = addUpdateCategorySchema.safeParse(payload);

    if (!validation.success) {
      const zodErrors = validation.error.issues.map((issue) => ({
        field: issue.path[0] as string,
        messages: [issue.message],
      }));

      setErrors(zodErrors);
      throw new Error("Validation failed");
    }

    const validatedPayload = validation.data;

    if (isUpdate && data?.id) {
      return await updateCategoryAsync(data.id, validatedPayload);
    }

    return await addCategoryAsync(validatedPayload);
  };

  const mutation = useMutation({
    mutationFn: submitCategory,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["categories"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["category"],
      });

      toast.success(
        isUpdate
          ? "Category record updated successfully"
          : "Category record added successfully",
      );

      closeModalFn();
    },

    onError: (error) => {
      if (axios.isAxiosError(error)) {
        if (error.response?.data.errors) {
          setErrors(error.response.data.errors);
        } else {
          setErrorMessage(error.response?.data.errorMessage);
        }
      }
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate(new FormData(e.currentTarget));
      }}
      className={`category-form ${action}`}
    >
      <div className="form-header">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <Input
        label="Category Name"
        name="name"
        placeholder="Enter category name"
        defaultValue={data?.name}
        errorMessage={nameError?.messages[0]}
      />
      {!isUpdate && (
        <Dropdown
          name="type"
          label="Type"
          options={typeOptions}
          onChangeFn={(option: TOption | null) =>
            setSelectedType(Number(option?.value))
          }
          errorMessage={typeError?.messages[0]}
        />
      )}

      {/* {!isUpdate && (
        <Dropdown
          name="type"
          label="Type"
          options={typeOptions}
          defaultOption={
            data?.type !== undefined
              ? {
                  value: data.type,
                  label: data.type === 0 ? "Expense" : "Income",
                }
              : undefined
          }
          errorMessage={typeError && typeError.messages[0]}
        />
      )} */}
      {selectedType === 0 && (
        <Input
          type="number"
          label="Budget Amount"
          name="budgetAmount"
          placeholder="Enter budget amount"
          defaultValue={data?.budgetAmount?.toString()}
          errorMessage={budgetAmountError?.messages[0]}
        />
      )}
      <Button
        type="submit"
        label={mutation.isPending ? "Saving..." : submitLabel}
        style={isUpdate ? "warning" : "success"}
        showIcon={false}
        isDisabled={mutation.isPending}
      />
      {errorMessage && <ErrorMessage errorMessage={errorMessage} />}
    </form>
  );
};

export default CategoryForm;
