document.addEventListener("DOMContentLoaded", () => {
  // --- Generic Print Functionality ---
  const printBtn = document.getElementById("print-btn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      const tableToPrint = document.querySelector(
        "#students-table, #data-table"
      );
      if (tableToPrint) {
        const printWindow = window.open("", "", "height=600,width=800");
        printWindow.document.write("<html><head><title>Print</title>");
        printWindow.document.write(
          "<style>body{font-family:sans-serif;} table{width:100%; border-collapse:collapse;} td,th{border:1px solid #ddd; padding:8px;} th{background-color:#f2f2f2;} .no-print{display:none;}</style>"
        );
        printWindow.document.write("</head><body>");

        // Clone the table and remove action columns before printing
        const tableClone = tableToPrint.cloneNode(true);
        Array.from(tableClone.querySelectorAll("th, td")).forEach((cell) => {
          if (cell.textContent === "Actions") cell.remove();
        });
        // This is a bit simplistic, a better way would be to add a class to the action cells
        Array.from(tableClone.querySelectorAll("tbody tr")).forEach((row) => {
          row.lastElementChild.remove();
        });

        printWindow.document.write(tableClone.outerHTML);
        printWindow.document.write("</body></html>");
        printWindow.document.close();
        printWindow.print();
      }
    });
  }

  // --- Add New Button Functionality ---
  const addNewBtn = document.getElementById("add-new-btn");
  if (addNewBtn) {
    addNewBtn.addEventListener("click", () => {
      const path = window.location.pathname.replace(/\/$/, "");
      const addPageMap = {
        "/students": "/students/add",
        "/buses": "/buses/add",
        "/routes": "/routes/add",
        "/drivers": "/drivers/add",
        "/payments": "/payments/add",
      };
      if (addPageMap[path]) {
        window.location.href = addPageMap[path];
      }
    });
  }

  // --- Student Page Specific Filtering ---
  const studentTable = document.getElementById("students-table");
  if (studentTable) {
    const nameSearch = document.getElementById("name-search");
    const deptFilter = document.getElementById("dept-filter");
    const yearFilter = document.getElementById("year-filter");
    const busFilter = document.getElementById("bus-filter");
    const studentRows = document.querySelectorAll(".student-row");

    const applyStudentFilters = () => {
      const nameQuery = nameSearch.value.toLowerCase().trim();
      const deptQuery = deptFilter.value;
      const yearQuery = yearFilter.value;
      const busQuery = busFilter.value;

      studentRows.forEach((row) => {
        const name = row
          .querySelector(".student-name")
          .textContent.toLowerCase()
          .trim();
        const dept = row.querySelector(".student-dept").textContent.trim();
        const year = row.querySelector(".student-year").textContent.trim();
        const bus = row.querySelector(".student-bus").textContent.trim();

        const nameMatch = name.includes(nameQuery);
        const deptMatch = deptQuery === "" || dept === deptQuery;
        const yearMatch = yearQuery === "" || year === yearQuery;
        const busMatch = busQuery === "" || bus === busQuery;

        row.style.display =
          nameMatch && deptMatch && yearMatch && busMatch ? "" : "none";
      });
    };

    [nameSearch, deptFilter, yearFilter, busFilter].forEach((el) => {
      if (el) {
        el.addEventListener("input", applyStudentFilters);
        el.addEventListener("change", applyStudentFilters);
      }
    });
  }

  // --- Payment Page Specific Filtering ---
  const paymentFilterBtns = document.querySelectorAll(".payment-filter-btn");
  if (paymentFilterBtns.length > 0) {
    const paymentRows = document.querySelectorAll(".payment-row");
    paymentFilterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        paymentFilterBtns.forEach((b) => {
          b.classList.replace("bg-blue-500", "bg-gray-200");
          b.classList.replace("text-white", "text-gray-700");
        });
        btn.classList.replace("bg-gray-200", "bg-blue-500");
        btn.classList.replace("text-gray-700", "text-white");

        const statusToShow = btn.getAttribute("data-status");
        paymentRows.forEach((row) => {
          row.style.display =
            statusToShow === "All" || row.dataset.status === statusToShow
              ? ""
              : "none";
        });
      });
    });
  }

  // --- Generic Search for other tables ---
  const genericSearchInput = document.getElementById("data-search");
  if (genericSearchInput && !studentTable) {
    // Exclude student page
    genericSearchInput.addEventListener("input", (e) => {
      const searchTerm = e.target.value.toLowerCase().trim();
      const table = document.getElementById("data-table");
      if (!table) return;

      const rows = table.querySelectorAll("tbody tr");
      const searchColumnIndex = Array.from(
        table.querySelectorAll("thead th")
      ).findIndex((th) => th.hasAttribute("data-search-column"));

      if (searchColumnIndex === -1) return;

      rows.forEach((row) => {
        const cell = row.querySelectorAll("td")[searchColumnIndex];
        if (cell) {
          row.style.display = cell.textContent
            .toLowerCase()
            .trim()
            .includes(searchTerm)
            ? ""
            : "none";
        }
      });
    });
  }

  // --- Image Modal Functionality ---
  const imageModal = document.getElementById("image-modal");
  if (imageModal) {
    const modalImage = document.getElementById("modal-image");
    const closeModalBtn = document.getElementById("close-modal");
    const viewProofBtns = document.querySelectorAll(".view-proof-btn");

    viewProofBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const imageUrl = btn.dataset.proofUrl;
        modalImage.src = imageUrl;
        imageModal.classList.remove("hidden");
        imageModal.classList.add("flex");
      });
    });

    const closeModal = () => {
      imageModal.classList.add("hidden");
      imageModal.classList.remove("flex");
      modalImage.src = ""; // Clear src to stop loading
    };

    closeModalBtn.addEventListener("click", closeModal);

    // Also close modal if user clicks on the background overlay
    imageModal.addEventListener("click", (e) => {
      if (e.target === imageModal) {
        closeModal();
      }
    });
  }
});
