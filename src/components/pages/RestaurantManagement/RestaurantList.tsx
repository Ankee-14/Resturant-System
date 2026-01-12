import React, { useEffect, useState, useMemo } from "react";
import { AxiosError } from "axios";
import { FaEdit } from "react-icons/fa";
import { Button } from '../../../components/atoms/Button/Button';
import { FormField } from "../../../components/molecules/FormField/FormField";
import { Modal } from "../../../components/organisms/Modal/Modal";
import { DataTable, type Column } from "../../../components/organisms/DataTable/DataTable";

import {
  addRestaurant,
  updateRestaurant,
  getRestaurant,
  type Restaurant,
  ValidationError,
} from "../../../api/restaurantManagement/RestaurantManagement.api";

import ConfirmModal from "../../organisms/Modal/ConfirmModal";
import styles from "./RestaurantList.module.css";

const RestaurantSingle: React.FC = () => {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    id: 0,

    name: "",
    address: "",
    city: "",
    email: "",
    phoneNumber: "",
    webSite: "",
  });
  const [logoImage, setLogoImage] = useState<File | null>(null);

  // Confirm modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmShowSuccess, setConfirmShowSuccess] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | undefined>(undefined);
  const [confirmConfirmText, setConfirmConfirmText] = useState('OK');

  useEffect(() => {
    loadRestaurant();
  }, []);

  const loadRestaurant = async () => {
    try {
      const response = await getRestaurant();
      if (response.statusCode === 2000 && response.data.length > 0) {
        const r = response.data[0];
        console.log("Loaded Restaurant Data:", r); // DEBUG: Check if 'id' exists here
        setRestaurant(r);
        setFormData({
          id: r.id || 0, // Restore ID assignment
          name: r.name ?? "",
          address: r.address ?? "",
          city: r.city ?? "",
          email: r.email ?? "",
          phoneNumber: r.phoneNumber ?? "",
          webSite: r.webSite ?? "",
        });
      }
    } catch (error) {
      console.error("Failed to fetch restaurant", error);
    }
  };

  const openModal = () => {
    if (restaurant) {
      setFormData({
        id: restaurant.id || 0,
        name: restaurant.name ?? "",
        address: restaurant.address ?? "",
        city: restaurant.city ?? "",
        email: restaurant.email ?? "",
        phoneNumber: restaurant.phoneNumber ?? "",
        webSite: restaurant.webSite ?? "",
      });
    } else {
      setFormData({
        id: 0,
        name: "",
        address: "",
        city: "",
        email: "",
        phoneNumber: "",
        webSite: "",
      });
    }
    setLogoImage(null); // reset file input
    setFieldErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setLogoImage(null);
    setFieldErrors({});
  };

  const clearFieldError = (field: string) => {
    setFieldErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const showSuccess = (msg: string) => {
    setConfirmTitle('Success');
    setConfirmMessage(msg);
    setConfirmShowSuccess(true);
    setConfirmConfirmText('OK');
    setConfirmAction(undefined);
    setConfirmOpen(true);
  };

  const showError = (msg: string) => {
    setConfirmTitle('Error');
    setConfirmMessage(msg);
    setConfirmShowSuccess(false);
    setConfirmConfirmText('OK');
    setConfirmAction(undefined);
    setConfirmOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!restaurant && !logoImage) {
      setFieldErrors({ logoImage: "Please select a logo image" });
      return;
    }

    try {
      setLoading(true);
      setFieldErrors({});

      if (restaurant && !restaurant.id) {
        console.error("Restaurant object missing ID:", restaurant);
        showError("Frontend Error: Restaurant ID not found. The backend 'GET' response is missing the 'id' field. Please fix your Java Backend DTO.");
        setLoading(false);
        return;
      }

      const response = restaurant
        ? await updateRestaurant({
          // Include existing logoImage string in DTO so backend knows we keep it
          dto: {
            ...formData,
            id: restaurant!.id // restaurant is guaranteed not null here
          },
          logoImage: logoImage || undefined,
        })
        : await addRestaurant({ dto: formData, logoImage: logoImage! });

      setRestaurant(response.data);
      closeModal();
      showSuccess(restaurant ? 'Updated successfully' : 'Created successfully');

    } catch (err: any) {
      console.error("Save error:", err);
      if (err instanceof ValidationError) {
        setFieldErrors(err.fieldErrors || {});
      } else if (err instanceof AxiosError) {
        const respData = err.response?.data;
        if (respData?.statusCode === 4022 && Array.isArray(respData.data)) {
          const errors: Record<string, string> = {};
          respData.data.forEach((item: any) => {
            const msg: string = item.message || item.error || "";
            const [field, ...rest] = msg.split(":").map(s => s.trim());
            const text = rest.join(":") || msg;
            if (field) errors[field] = text;
          });
          setFieldErrors(errors);

          // Heuristic: If name and address are both missing, it's likely the Backend DTO is broken
          if (errors.name && errors.address) {
            showError("Backend Rejected Data: All fields appear missing. This usually means your Java 'RestaurantDto' class is missing '@Data' or Getters/Setters.");
          }
        } else {
          showError(err.response?.data?.statusMessage || "API error occurred");
        }
      } else if (err instanceof Error) {
        showError(err.message);
      } else {
        showError("Unexpected error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<Restaurant>[] = useMemo(() => [
    {
      header: 'Logo',
      accessor: (r) => {
        let src = "https://placehold.co/40";
        if (r.logoImage) {
          if (r.logoImage.startsWith('http')) {
            src = r.logoImage;
          } else {
            src = `data:image/png;base64,${r.logoImage}`;
          }
        }
        return (
          <img
            src={src}
            alt={r.name}
            className={styles.logoImg}
            style={{ objectFit: 'cover', width: '40px', height: '40px', borderRadius: '50%' }}
          />
        );
      }
    },
    { header: 'Name', accessor: (r) => r.name },
    { header: 'Address', accessor: (r) => r.address },
    { header: 'City', accessor: (r) => r.city },
    { header: 'Email', accessor: (r) => r.email },
    { header: 'Phone', accessor: (r) => r.phoneNumber },
    {
      header: 'Website',
      accessor: (r) => r.webSite ? <a href={r.webSite} target="_blank" rel="noreferrer">Visit</a> : '-'
    },
    {
      header: 'Action',
      accessor: () => (
        <button onClick={openModal} title="Edit Restaurant">
          <FaEdit size={20} aria-hidden="true" />
        </button>
      )
    }
  ], [restaurant]);

  const tableData = restaurant ? [restaurant] : [];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Restaurant Management</h1>
        <Button
          onClick={openModal}
          disabled={!!restaurant}
          title={restaurant ? "Only one restaurant is allowed" : ""}
        >
          + Add Restaurant
        </Button>
      </div>

      <div className={styles.tableContainer}>
        <DataTable
          columns={columns}
          data={tableData}
          keyExtractor={(r) => (r.id || 'new').toString()}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={restaurant ? "Update Restaurant" : "Add Restaurant"}
      >
        <form onSubmit={handleSubmit} className={styles.form}>
          <FormField
            label="Name"
            required
            value={formData.name}
            onChange={(e) => { setFormData(prev => ({ ...prev, name: e.target.value })); clearFieldError("name"); }}
            error={fieldErrors.name}
          />
          <FormField
            label="Address"
            required
            value={formData.address}
            onChange={(e) => { setFormData(prev => ({ ...prev, address: e.target.value })); clearFieldError("address"); }}
            error={fieldErrors.address}
          />
          <FormField
            label="City"
            required
            value={formData.city}
            onChange={(e) => { setFormData(prev => ({ ...prev, city: e.target.value })); clearFieldError("city"); }}
            error={fieldErrors.city}
          />
          <FormField
            label="Email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => { setFormData(prev => ({ ...prev, email: e.target.value })); clearFieldError("email"); }}
            error={fieldErrors.email}
          />
          <FormField
            label="Phone Number"
            required
            value={formData.phoneNumber}
            onChange={(e) => { setFormData(prev => ({ ...prev, phoneNumber: e.target.value })); clearFieldError("phoneNumber"); }}
            error={fieldErrors.phoneNumber}
          />
          <FormField
            label="Website"
            value={formData.webSite}
            onChange={(e) => { setFormData(prev => ({ ...prev, webSite: e.target.value })); clearFieldError("webSite"); }}
            error={fieldErrors.webSite}
          />
          <FormField
            label="Logo Image"
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setLogoImage(e.target.files?.[0] || null); clearFieldError("logoImage"); }}
            error={fieldErrors.logoImage}
          />

          <div className={styles.formActions}>
            <Button type="button" variant="secondary" onClick={closeModal} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? 'Saving...' : restaurant ? 'Update' : 'Save'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={confirmTitle}
        message={confirmMessage}
        showSuccess={confirmShowSuccess}
        confirmText={confirmConfirmText}
        onConfirm={confirmAction}
      />
    </div>
  );
};

export default RestaurantSingle;
