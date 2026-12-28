import { StorageImage } from "@/components/StorageImage";
import { useState, useEffect, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, Upload, MapPin, ChevronDown, ChevronUp, Camera, Image as ImageIcon, Eye, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { LocationPickerMap } from "@/components/map/LocationPickerMap";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Capacitor } from "@capacitor/core";
import { uploadOrderImage } from "@/utils/orderImageUpload";
import { Camera as CapCamera, CameraResultType, CameraSource } from "@capacitor/camera";

export interface OrderItem {
  id: string;
  itemType: string;
  itemData: Record<string, string>;
  imageFile?: File;
  imageUrl?: string;
  pickupLat?: number;
  pickupLng?: number;
  /** Set when a saved draft lost a photo that existed only in memory; cleared once the item is saved again. */
  needsPhoto?: boolean;
}

interface OrderItemFormProps {
  onAddItem: (item: OrderItem) => void;
  initialItem?: OrderItem | null;
  submitLabel?: string;
  onCancel?: () => void;
  /** Place Order before sign-up: keep a chosen photo in memory and upload it once the account exists. */
  allowDeferredPhoto?: boolean;
  /** Persist a replacement photo immediately for an existing order item. */
  onPhotoChange?: (itemId: string, file: File | null) => void;
}

export const OrderItemForm = ({ onAddItem, initialItem, submitLabel, onCancel, allowDeferredPhoto = false, onPhotoChange }: OrderItemFormProps) => {
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [picking, setPicking] = useState(false);
  const [itemType, setItemType] = useState("");
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string>("");
  const [viewImageOpen, setViewImageOpen] = useState(false);
  const [pickupLocation, setPickupLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showPickupMap, setShowPickupMap] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const isNative = Capacitor.isNativePlatform();
  const previewSrc = localPreviewUrl || existingImageUrl || "";

  const resetFields = () => {
    setFormData({});
    setImageFile(null);
    setLocalPreviewUrl(null);
    setExistingImageUrl("");
    setPickupLocation(null);
    setShowPickupMap(false);
    setShowMoreDetails(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleItemTypeChange = (value: string) => {
    if (value === itemType) return;
    setItemType(value);
    resetFields();
  };

  useEffect(() => {
    if (initialItem) {
      setItemType(initialItem.itemType);
      setFormData(initialItem.itemData || {});
      setExistingImageUrl(initialItem.imageUrl || "");
      // A photo chosen before sign-up has not been uploaded yet: keep working with the file itself.
      const pendingFile = !initialItem.imageUrl && initialItem.imageFile ? initialItem.imageFile : null;
      setImageFile(pendingFile);
      setLocalPreviewUrl(pendingFile ? URL.createObjectURL(pendingFile) : null);
      if (initialItem.pickupLat != null && initialItem.pickupLng != null) {
        setPickupLocation({ lat: initialItem.pickupLat, lng: initialItem.pickupLng });
      } else {
        setPickupLocation(null);
      }
    }
  }, [initialItem]);


  useEffect(() => () => { if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl); }, [localPreviewUrl]);

  const itemTypeFields: Record<string, { label: string; type: string; placeholder: string; required?: boolean; min?: number }[]> = {
    Cloth: [
      { label: "Shop/Store Name", type: "text", placeholder: "Name of store", required: true },
      { label: "Item Description", type: "text", placeholder: "What you want to buy", required: true },
      { label: "Dress Code", type: "text", placeholder: "Dress/suit code or article number", required: true },
      { label: "Quantity", type: "number", placeholder: "1 (optional)", min: 1 },
      { label: "Expected Price (PKR)", type: "number", placeholder: "Price per item", required: true, min: 0 },
      { label: "Special Instructions", type: "textarea", placeholder: "Any specific requirements (optional)" },
    ],
    Food: [
      { label: "Restaurant/Shop Name", type: "text", placeholder: "Name of restaurant", required: true },
      { label: "Item Name", type: "text", placeholder: "What to order", required: true },
      { label: "Quantity", type: "number", placeholder: "1 (optional)", min: 1 },
      { label: "Price (PKR)", type: "number", placeholder: "Price per item", required: true, min: 0 },
      { label: "Special Instructions", type: "textarea", placeholder: "Extra spicy, no onions, etc. (optional)" },
    ],
    Commodities: [
      { label: "Shop Name", type: "text", placeholder: "Store name", required: true },
      { label: "Item Description", type: "text", placeholder: "What you need", required: true },
      { label: "Quantity", type: "number", placeholder: "1 (optional)", min: 1 },
      { label: "Price (PKR)", type: "number", placeholder: "Price per item", required: true, min: 0 },
      { label: "Instructions", type: "textarea", placeholder: "Any specific requirements (optional)" },
    ],
    Gifts: [
      { label: "Shop Name", type: "text", placeholder: "Gift shop name", required: true },
      { label: "Gift Description", type: "text", placeholder: "Flowers, Cake, etc.", required: true },
      { label: "Quantity", type: "number", placeholder: "1 (optional)", min: 1 },
      { label: "Price (PKR)", type: "number", placeholder: "Price per item", required: true, min: 0 },
      { label: "Instructions", type: "textarea", placeholder: "Message on card, etc. (optional)" },
    ],
    Others: [
      { label: "Shop/Location Name", type: "text", placeholder: "Where to get it from", required: true },
      { label: "Description", type: "textarea", placeholder: "Describe what you need", required: true },
      { label: "Price (PKR)", type: "number", placeholder: "Price per item", required: true, min: 0 },
      { label: "Instructions", type: "textarea", placeholder: "Any specific requirements (optional)" },
    ],
  };

  const handleFieldChange = (label: string, value: string) => {
    setFormData({ ...formData, [label]: value });
  };

  const setSelectedFile = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Image must be less than 5MB",
        variant: "destructive",
      });
      return;
    }
    setImageFile(file);
    setExistingImageUrl("");
    setLocalPreviewUrl(URL.createObjectURL(file));
    if (initialItem) onPhotoChange?.(initialItem.id, file);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const nativePick = async (source: CameraSource) => {
    if (picking) return;
    setPicking(true);
    try {
      const image = await CapCamera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source,
      });
      if (image.webPath) {
        const response = await fetch(image.webPath);
        if (!response.ok) throw new Error("Could not read photo");
        const blob = await response.blob();
        const format = image.format || "jpeg";
        const file = new File([blob], `photo_${Date.now()}.${format}`, { type: `image/${format}` });
        setSelectedFile(file);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/cancel/i.test(message)) toast({ title: "Unable to open photos", description: "Please allow camera and photo access in Settings. If this continues, update the app.", variant: "destructive" });
    } finally {
      setPicking(false);
    }
  };

  const handleTakePhoto = () => {
    if (isNative && Capacitor.isPluginAvailable("Camera")) return nativePick(CameraSource.Camera);
    cameraInputRef.current?.click();
  };

  const handleChooseFromGallery = () => {
    if (isNative && Capacitor.isPluginAvailable("Camera")) return nativePick(CameraSource.Photos);
    fileInputRef.current?.click();
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setLocalPreviewUrl(null);
    setExistingImageUrl("");
    if (initialItem) onPhotoChange?.(initialItem.id, null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };


  const isFormValid = () => {
    if (!itemType) return false;
    const fields = itemTypeFields[itemType];
    if (!fields) return false;

    // Only check required fields
    for (const field of fields) {
      if (field.required) {
        const value = formData[field.label];
        if (!value || value.trim() === "") return false;
      }
    }

    // Cloth requires an attached image
    if (itemType === "Cloth" && !imageFile && !existingImageUrl) return false;

    return true;
  };

  const handleAddItem = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try { await addItem(); } finally { savingRef.current = false; setSaving(false); }
  };

  const addItem = async () => {
    if (!isFormValid()) {
      toast({
        title: "Incomplete Form",
        description: "Please fill all required fields",
        variant: "destructive",
      });
      return;
    }

    let imageUrl = existingImageUrl || "";
    if (imageFile) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user && !allowDeferredPhoto) {
        toast({
          title: "Not signed in",
          description: "Please sign in again to attach images",
          variant: "destructive",
        });
        return;
      }
      if (user && !allowDeferredPhoto) {
        try {
          imageUrl = await uploadOrderImage(user.id, imageFile);
        } catch (uploadError) {
          console.error("Order image upload failed:", uploadError);
          toast({
            title: "Upload Failed",
            description: (uploadError instanceof Error && uploadError.message) || "Failed to upload image",
            variant: "destructive",
          });
          return;
        }
      }
    }

    const item: OrderItem = {
      id: initialItem?.id || Math.random().toString(36).substr(2, 9),
      itemType,
      itemData: formData,
      imageFile: imageFile || undefined,
      imageUrl,
      pickupLat: pickupLocation?.lat,
      pickupLng: pickupLocation?.lng,
    };

    onAddItem(item);
    
    // Reset form
    setItemType("");
    resetFields();

    
    toast({
      title: initialItem ? "Item Updated" : "Item Added",
      description: initialItem ? "Item updated in your order" : "Item added to your order",
    });
  };

  const renderField = (field: (typeof itemTypeFields)[string][number]) => {
            const isPrice = field.label.toLowerCase().includes("price");
            const isQuantity = field.label.toLowerCase().includes("quantity");
            return (
              <div key={field.label} className="space-y-2 w-full">
                <label htmlFor={`item-field-${field.label}`} className="mobile-label">
                  {field.label}
                  {field.required && <span className="text-destructive ml-1">*</span>}
                </label>
                {field.type === "textarea" ? (
                  <Textarea
                    id={`item-field-${field.label}`}
                    className="mobile-input min-h-[100px] py-3 w-full"
                    placeholder={field.placeholder}
                    value={formData[field.label] || ""}
                    onChange={(e) => handleFieldChange(field.label, e.target.value)}
                    rows={3}
                  />
                ) : isPrice || isQuantity ? (
                  <Input
                    id={`item-field-${field.label}`}
                    className="mobile-input w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    type="text"
                    inputMode="numeric"
                    placeholder={field.placeholder}
                    value={formData[field.label] || ""}
                    onChange={(e) => {
                      // Strip anything that's not a digit (removes '-', letters, spinners not applicable)
                      const cleaned = e.target.value.replace(/[^0-9]/g, "");
                      handleFieldChange(field.label, cleaned);
                    }}
                  />
                ) : (
                  <Input
                    id={`item-field-${field.label}`}
                    className="mobile-input w-full"
                    type={field.type}
                    placeholder={field.placeholder}
                    value={formData[field.label] || ""}
                    onChange={(e) => handleFieldChange(field.label, e.target.value)}
                    min={field.min}
                  />
                )}
              </div>
            );
  };

  return (
    <div className="space-y-5 w-full max-w-full overflow-hidden">
      <div className="space-y-2 w-full">
        <label className="mobile-label">Item Type</label>
        <Select value={itemType} onValueChange={handleItemTypeChange}>
          <SelectTrigger className="mobile-input w-full">
            <SelectValue placeholder="Select item type" />
          </SelectTrigger>
          <SelectContent className="bg-background border border-border z-50">
            <SelectItem value="Cloth">Cloth</SelectItem>
            <SelectItem value="Food">Food</SelectItem>
            <SelectItem value="Commodities">Commodities</SelectItem>
            <SelectItem value="Gifts">Gifts</SelectItem>
            <SelectItem value="Others">Others</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {itemType && itemTypeFields[itemType] && (
        <>
          {itemTypeFields[itemType].filter((field) => !field.label.toLowerCase().includes("instructions")).map(renderField)}

          <div className="space-y-2 w-full">
            <label className="mobile-label">
              Attach Image {itemType === "Cloth" ? <span className="text-destructive ml-1">*</span> : "(Optional)"}
            </label>
            <div className="flex flex-col gap-2 w-full">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
                className="hidden"
              />

              <div className="flex gap-2 w-full">
                <Button type="button" variant="outline" onClick={handleTakePhoto} disabled={picking || saving} className="flex-1 h-12 rounded-xl">
                  <Camera className="h-4 w-4 mr-2" />
                  Take Photo
                </Button>
                <Button type="button" variant="outline" onClick={handleChooseFromGallery} disabled={picking || saving} className="flex-1 h-12 rounded-xl">
                  <ImageIcon className="h-4 w-4 mr-2" />
                  Gallery
                </Button>
              </div>

              {previewSrc && (
                <div className="rounded-xl border border-border p-2 space-y-2">
                  <StorageImage bucket="order-images"
                    src={previewSrc}
                    alt="Attached item image preview"
                    className="w-full max-h-40 object-contain rounded-lg"
                  />
                  {imageFile && (
                    <span className="text-sm text-muted-foreground flex items-center">
                      <Upload className="h-4 w-4 mr-1 shrink-0" />
                      <span className="truncate">{imageFile.name}</span>
                    </span>
                  )}
                  <div className="flex gap-2">
                    <Button type="button" variant="secondary" size="sm" className="flex-1" onClick={() => setViewImageOpen(true)}>
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                    <Button type="button" variant="destructive" size="sm" className="flex-1" onClick={handleRemoveImage}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Remove
                    </Button>
                  </div>
                </div>
              )}

              {itemType === "Cloth" && !previewSrc && (
                <span className="text-xs text-destructive">Image is required for clothing items</span>
              )}
            </div>

            <Dialog open={viewImageOpen} onOpenChange={setViewImageOpen}>
              <DialogContent className="max-w-lg">
                {previewSrc && (
                  <StorageImage bucket="order-images" src={previewSrc} alt="Attached item image" className="w-full max-h-[70vh] object-contain rounded-lg" />
                )}
              </DialogContent>
            </Dialog>
          </div>



          <Collapsible open={showMoreDetails} onOpenChange={setShowMoreDetails} className="border-t pt-4 w-full">
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline" className="w-full justify-between h-12 rounded-xl">
                <span>Add more details (optional)</span>
                {showMoreDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-4 space-y-4">
              {itemTypeFields[itemType].filter((field) => field.label.toLowerCase().includes("instructions")).map(renderField)}
            
            <div className="space-y-2 w-full">
              <label htmlFor="item-pickup-address" className="mobile-label">Pickup Address (Optional)</label>
              <Input
                className="mobile-input w-full"
                id="item-pickup-address"
                placeholder="Enter pickup address for this item"
                value={formData["Pickup Address"] || ""}
                onChange={(e) => handleFieldChange("Pickup Address", e.target.value)}
              />
            </div>

            <Collapsible open={showPickupMap} onOpenChange={setShowPickupMap}>
              <CollapsibleTrigger asChild>
                <Button type="button" variant="outline" className="w-full justify-between h-12 rounded-xl">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm">Select Pickup on Map</span>
                  </span>
                  {showPickupMap ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Click on the map to mark pickup location</p>
                  <LocationPickerMap
                    onLocationSelect={(lat, lng) => setPickupLocation({ lat, lng })}
                    label="Pickup Location"
                  />
                  {pickupLocation && (
                    <p className="text-sm text-green-600 font-medium">
                      ✓ Location: {pickupLocation.lat.toFixed(4)}, {pickupLocation.lng.toFixed(4)}
                    </p>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
            </CollapsibleContent>
          </Collapsible>

          <div className="space-y-3 pt-2">
            {!isFormValid() && (
              <div className="p-3 bg-accent/10 border border-accent/20 rounded-xl">
                <p className="text-sm text-accent-foreground">
                  ⚠️ Please fill all required fields (marked with *)
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                onClick={handleAddItem}
                className="flex-1 mobile-button"
                disabled={!isFormValid() || saving || picking}
              >
                <Plus className="h-5 w-5 mr-2" />
                {saving ? "Saving…" : submitLabel || (initialItem ? "Update Item" : "Add Item to Order")}
              </Button>
              {onCancel && (
                <Button type="button" variant="outline" onClick={onCancel} className="mobile-button">
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
