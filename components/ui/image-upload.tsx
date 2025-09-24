'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Upload, Crown } from 'lucide-react';
import { useUserPlan } from '@/hooks/useUserPlan';

interface ImageUploadComponentProps {
  onImagesChange: (files: File[]) => void;
  existingImages?: Array<{
    id: string;
    fileUrl: string;
    fileName: string;
    fileSize: number;
  }>;
  onRemoveImage?: (imageId: string) => void;
  maxImages?: number;
  className?: string;
  disabled?: boolean;
}

export function ImageUploadComponent({
  onImagesChange,
  existingImages = [],
  onRemoveImage,
  maxImages = 10,
  className = '',
  disabled = false,
}: ImageUploadComponentProps) {
  const { data: userPlan } = useUserPlan();
  const canUploadImages = userPlan?.limits?.canUploadImages || false;
  const planLoading = !userPlan;
  const [uploadedImages, setUploadedImages] = React.useState<File[]>([]);
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!canUploadImages && !planLoading) {
      setShowUpgradeModal(true);
      return;
    }

    const files = Array.from(event.target.files || []);
    const newImages = [...uploadedImages, ...files];

    // Respect max images limit
    if (newImages.length <= maxImages) {
      setUploadedImages(newImages);
      onImagesChange(newImages);
    } else {
      // Handle max images exceeded
      const trimmedImages = newImages.slice(0, maxImages);
      setUploadedImages(trimmedImages);
      onImagesChange(trimmedImages);
    }
  };

  const removeUploadedImage = (index: number) => {
    const newImages = uploadedImages.filter((_, i) => i !== index);
    setUploadedImages(newImages);
    onImagesChange(newImages);
  };

  const totalImages = existingImages.length + uploadedImages.length;
  const canAddMore = totalImages < maxImages;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Images</Label>
        {!canUploadImages && !planLoading && (
          <div className="flex items-center space-x-1 text-amber-600">
            <Crown className="w-4 h-4" />
            <span className="text-xs font-medium">Premium</span>
          </div>
        )}
      </div>

      {/* Upload Area */}
      {canAddMore && (
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            canUploadImages && !disabled
              ? 'border-gray-300 hover:border-gray-400'
              : 'border-gray-200 bg-gray-50 cursor-not-allowed'
          }`}
          onClick={() => {
            if (!canUploadImages && !planLoading && !disabled) {
              setShowUpgradeModal(true);
            }
          }}
        >
          <Upload className={`w-8 h-8 mx-auto mb-2 ${
            canUploadImages && !disabled ? 'text-gray-400' : 'text-gray-300'
          }`} />
          <p className={`text-sm mb-2 ${
            canUploadImages && !disabled ? 'text-gray-600' : 'text-gray-400'
          }`}>
            Drag and drop images here or click to browse
          </p>
          <p className={`text-xs mb-3 ${
            canUploadImages && !disabled ? 'text-gray-500' : 'text-gray-400'
          }`}>
            PNG, JPG, GIF up to 10MB
          </p>
          {!canUploadImages && !planLoading && (
            <div className="flex items-center justify-center space-x-1 text-amber-600 mb-3">
              <Crown className="w-4 h-4" />
              <span className="text-xs font-medium">Upgrade to upload images</span>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageUpload}
            className="hidden"
            id="image-upload"
            disabled={!canUploadImages || disabled}
          />
          <Button
            variant="outline"
            asChild
            disabled={!canUploadImages || disabled}
            className={!canUploadImages || disabled ? "opacity-50 cursor-not-allowed" : ""}
          >
            <label htmlFor="image-upload" onClick={(e) => e.stopPropagation()}>
              Select Files
            </label>
          </Button>
        </div>
      )}

      {/* Image Count */}
      <div className="text-xs text-muted-foreground">
        {totalImages} of {maxImages} images used
      </div>

      {/* Existing Images */}
      {existingImages.length > 0 && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">Current Images</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {existingImages.map((image) => (
              <div key={image.id} className="relative group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.fileUrl}
                  alt={image.fileName}
                  className="w-full h-24 object-cover rounded-lg border border-gray-200"
                />
                {onRemoveImage && (
                  <button
                    onClick={() => onRemoveImage(image.id)}
                    className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 shadow-sm cursor-pointer z-10"
                    title="Remove image"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition-colors" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Images to Upload */}
      {uploadedImages.length > 0 && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">New Images</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {uploadedImages.map((file, index) => (
              <div key={index} className="relative group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={URL.createObjectURL(file)}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-24 object-cover rounded-lg border border-gray-200"
                />
                <button
                  onClick={() => removeUploadedImage(index)}
                  className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 shadow-sm cursor-pointer z-10"
                  title="Remove image"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition-colors" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-center w-12 h-12 mx-auto bg-amber-100 dark:bg-amber-900/20 rounded-full mb-4">
              <Crown className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <h3 className="text-lg font-semibold text-center mb-2">
              Upgrade Required
            </h3>
            <p className="text-muted-foreground text-center mb-6">
              Image upload is a premium feature. Upgrade your plan to upload images to your trades.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                onClick={() => setShowUpgradeModal(false)}
                className="flex-1"
              >
                Maybe Later
              </Button>
              <Button
                onClick={() => {
                  window.location.href = '/dashboard/upgrade';
                }}
                className="flex-1 bg-amber-600 hover:bg-amber-700"
              >
                Upgrade Now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}