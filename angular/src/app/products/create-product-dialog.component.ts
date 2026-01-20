import { Component, EventEmitter, Output, Injector, OnInit, ChangeDetectorRef } from '@angular/core';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { ProductServiceProxy, CreateProductDto } from '@shared/service-proxies/service-proxies';
import { finalize } from 'rxjs/operators';
import { AppComponentBase } from '@shared/app-component-base';
import * as moment from 'moment'; // <--- Import Moment

@Component({
    templateUrl: './create-product-dialog.component.html'
})
export class CreateProductDialogComponent extends AppComponentBase implements OnInit {
    saving = false;
    product: CreateProductDto = new CreateProductDto();
    id: number; // For edit mode

    // UI Variable for PrimeNG DatePicker (It needs 'Date', not 'Moment')
    releaseDateUi: Date;

    @Output() onSave = new EventEmitter<any>();

    constructor(
        injector: Injector,
        public _productService: ProductServiceProxy,
        public bsModalRef: BsModalRef,
        private _cdr: ChangeDetectorRef
    ) {
        super(injector);
        // Initialize default values
        this.product.isActive = true;
        this.product.quantity = 0;
    }

    ngOnInit(): void {
        if (this.id) {
            this._productService.get(this.id).subscribe((result) => {
                this.product = new CreateProductDto();
                this.product.init(result);

                // --- DATE CONVERSION (Read): Backend (Moment) -> UI (Date) ---
                if (result.releaseDate) {
                    this.releaseDateUi = result.releaseDate.toDate();
                }

                // Fallback manual map if init doesn't work as expected
                this.product.name = result.name;
                this.product.price = result.price;
                this.product.quantity = result.quantity;
                this.product.description = result.description;
                this.product.isActive = result.isActive;

                this._cdr.detectChanges(); // Force update
            });
        }
    }

    save(): void {
        this.saving = true;

        // --- DATE CONVERSION (Write): UI (Date) -> Backend (Moment) ---
        if (this.releaseDateUi) {
            this.product.releaseDate = moment(this.releaseDateUi);
        } else {
            this.product.releaseDate = null;
        }

        if (this.id) {
            this._productService
                .update(this.id, this.product)
                .pipe(
                    finalize(() => {
                        this.saving = false;
                    })
                )
                .subscribe(() => {
                    this.notify.info(this.l('SavedSuccessfully'));
                    this.bsModalRef.hide();
                    this.onSave.emit();
                });
        } else {
            this._productService
                .create(this.product)
                .pipe(
                    finalize(() => {
                        this.saving = false;
                    })
                )
                .subscribe(() => {
                    this.notify.info(this.l('SavedSuccessfully'));
                    this.bsModalRef.hide();
                    this.onSave.emit();
                });
        }
    }
}