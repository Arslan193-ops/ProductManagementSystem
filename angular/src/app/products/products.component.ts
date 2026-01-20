import { Component, Injector, ChangeDetectorRef } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import {
  PagedListingComponentBase,
  PagedRequestDto
} from '@shared/paged-listing-component-base';
import {
  ProductServiceProxy,
  ProductDto,
  ProductDtoPagedResultDto
} from '@shared/service-proxies/service-proxies';
import { CreateProductDialogComponent } from './create-product-dialog.component';

// Request DTO
class PagedProductsRequestDto extends PagedRequestDto {
  keyword: string;
  isActive: boolean | null;
}

@Component({
  templateUrl: './products.component.html',
  animations: [appModuleAnimation()]
})
export class ProductsComponent extends PagedListingComponentBase<ProductDto> {

  products: ProductDto[] = [];
  keyword = '';
  isActive: boolean | undefined = undefined;
  skipCount = 0; // Needed for PrimeNG Paginator

  statusOptions = [
    { label: 'All Status', value: undefined },
    { label: 'Active', value: true },
    { label: 'Inactive', value: false }
  ];

  constructor(
    injector: Injector,
    private _productService: ProductServiceProxy,
    private _modalService: BsModalService,
    private _cdr: ChangeDetectorRef
  ) {
    super(injector, _cdr);
  }

  // --- List Method (Standard) ---
  protected list(
    request: PagedProductsRequestDto,
    pageNumber: number,
    finishedCallback: Function
  ): void {
    request.keyword = this.keyword;
    request.isActive = this.isActive;
    request.skipCount = this.skipCount;
    request.maxResultCount = this.pageSize;

    this._productService
      .getAll(
        request.keyword,
        request.isActive === null ? undefined : request.isActive,
        undefined,
        request.skipCount,
        request.maxResultCount
      )
      .pipe(
        finalize(() => {
          finishedCallback();
        })
      )
      .subscribe((result: ProductDtoPagedResultDto) => {
        this.products = result.items;
        this.showPaging(result, pageNumber);
        this._cdr.detectChanges();
      });
  }

  // --- Helpers ---
  protected delete(product: ProductDto): void {
    abp.message.confirm(
      this.l('AreYouSureToDelete', product.name),
      undefined,
      (result: boolean) => {
        if (result) {
          this._productService.delete(product.id).subscribe(() => {
            abp.notify.success(this.l('SuccessfullyDeleted'));
            this.refresh();
          });
        }
      }
    );
  }

  createProduct(): void {
    this.showCreateOrEditProductDialog();
  }

  editProduct(product: ProductDto): void {
    this.showCreateOrEditProductDialog(product.id);
  }

  private showCreateOrEditProductDialog(id?: number): void {
    let createOrEditUserDialog: BsModalRef;
    if (!id) {
      createOrEditUserDialog = this._modalService.show(
        CreateProductDialogComponent,
        { class: 'modal-lg' }
      );
    } else {
      createOrEditUserDialog = this._modalService.show(
        CreateProductDialogComponent,
        { class: 'modal-lg', initialState: { id: id } }
      );
    }

    createOrEditUserDialog.content.onSave.subscribe(() => {
      this.refresh();
    });
  }

  // Paginator Handler
  onPageChange(event: any): void {
    this.skipCount = event.first;
    this.pageSize = event.rows;
    this.getDataPage((this.skipCount / this.pageSize) + 1);
  }
}